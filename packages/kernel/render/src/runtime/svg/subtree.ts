import type { IRAnimationTrack, Scene, ScenePrimitive } from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import { encodePropertyPath } from '@retikz/foundation';
import type { SceneBinding, SceneIdentity, SceneOccurrence, SceneOutputPatch } from '@retikz/reconciler';

import { classifyProperty, evaluateTrack, isAutoplayTrigger } from '../../animation';
import { RetikzRenderError, RetikzRenderErrorCode } from '../../error';
import type { SvgNode } from '../../svg';
import { buildSvgDocument } from '../../svg';
import type { InputRenderRuntimeConfig } from '../config';
import type { SvgRendererImmutableOptions } from '../renderer';
import type { SceneRuntimeSnapshot } from '../scene-frame';
import type { SceneIdentityMap } from '../shared';
import { createSceneIdentityMap } from '../shared';
import type { MutationJournal } from './dom';
import { createSvgElement, findElementCandidate, reconcileElement } from './dom';

/** SVG 用相对子树根的路径定位图元；根路径为空 */
type SvgSubtreeNode = Pick<SceneBinding, 'identity'> & Readonly<{ primitivePath: PropertyPath }>;

/** SVG 局部更新所需的根图元及其身份索引 */
type SvgSubtree = Readonly<{
  root: SceneIdentity;
  primitive: ScenePrimitive;
  topology: ReadonlyArray<SvgSubtreeNode>;
}>;

const topologyPathKey = (path: PropertyPath): string => encodePropertyPath(path);

/** 统计当前播放或截帧配置下实际会物化的动画 wrapper */
const animationWrapperCount = (
  tracks: ScenePrimitive['animations'] | Scene['animations'],
  config: InputRenderRuntimeConfig,
  matches: (track: IRAnimationTrack) => boolean,
): number => {
  // Runtime snapshot 只把同一 JSON track 深度只读化；求值器不改写输入
  const candidates = tracks?.map(track => track).filter(matches) ?? [];
  const snapshotAt = config.animation?.snapshotAt;
  if (snapshotAt !== undefined) {
    return candidates.filter(track => isAutoplayTrigger(track) && evaluateTrack(track, snapshotAt) !== null).length;
  }

  return config.animation?.enabled === false ? 0 : candidates.length;
};

/** 定位 transform 动画 wrapper 内真正承载 primitive children 的 descriptor 与元素 */
const unwrapPrimitiveContent = (
  primitive: ScenePrimitive,
  descriptor: SvgNode,
  element: SVGElement,
  config: InputRenderRuntimeConfig,
): Readonly<{ descriptor: SvgNode; element: SVGElement }> => {
  const wrapperCount = animationWrapperCount(
    primitive.animations,
    config,
    track => classifyProperty(track.property) === 'transform',
  );
  let contentDescriptor = descriptor;
  let contentElement = element;

  for (let index = 0; index < wrapperCount; index += 1) {
    const childDescriptor: unknown = Reflect.get(contentDescriptor.children ?? [], 0);
    const childElement = contentElement.firstElementChild;
    if (
      typeof childDescriptor !== 'object' ||
      childDescriptor === null ||
      !(childElement instanceof element.ownerDocument.defaultView!.SVGElement)
    ) {
      break;
    }

    contentDescriptor = childDescriptor as SvgNode;
    contentElement = childElement;
  }

  return { descriptor: contentDescriptor, element: contentElement };
};

type SvgRootDescriptorPlan = Readonly<{
  /** defs/style 等 renderer-owned 资源头 */
  head: ReadonlyArray<SvgNode>;
  /** Scene root viewBox 动画产生的 camera wrapper 链 */
  wrappers: ReadonlyArray<SvgNode>;
  /** 与 snapshot 顶层 primitives 同序的 descriptors */
  primitives: ReadonlyArray<SvgNode>;
}>;

/** 拆分 SVG document 的资源头、camera wrapper 链与顶层 primitive descriptors */
const buildRootDescriptorPlan = (
  snapshot: SceneRuntimeSnapshot,
  descriptor: SvgNode,
  config: InputRenderRuntimeConfig,
): SvgRootDescriptorPlan => {
  const children = (descriptor.children ?? []).filter((child): child is SvgNode => typeof child !== 'string');
  const wrapperCount = animationWrapperCount(snapshot.scene.animations, config, track => track.property === 'viewBox');
  if (wrapperCount === 0) {
    const headCount = children.length - snapshot.scene.primitives.length;
    if (headCount < 0)
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG root descriptor primitive count is invalid');

    return { head: children.slice(0, headCount), wrappers: [], primitives: children.slice(headCount) };
  }

  const head = children.slice(0, -1);
  let cursor = children.at(-1);
  const wrappers: Array<SvgNode> = [];

  for (let index = 0; index < wrapperCount; index += 1) {
    if (cursor === undefined)
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG camera wrapper descriptor is missing');

    wrappers.push(cursor);
    if (index < wrapperCount - 1) {
      const child: unknown = Reflect.get(cursor.children ?? [], 0);
      if (typeof child !== 'object' || child === null)
        throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG camera wrapper chain is invalid');

      cursor = child as SvgNode;
    }
  }

  const primitives = (cursor?.children ?? []).filter((child): child is SvgNode => typeof child !== 'string');
  if (primitives.length !== snapshot.scene.primitives.length) {
    throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG camera wrapper primitive count is invalid');
  }

  return { head, wrappers, primitives };
};

export const buildSubtreeDescriptor = (
  snapshot: SceneRuntimeSnapshot,
  subtree: SvgSubtree,
  config: InputRenderRuntimeConfig,
  options: SvgRendererImmutableOptions,
): SvgNode => {
  const descriptor = buildSvgDocument(
    {
      layout: snapshot.scene.layout,
      primitives: [subtree.primitive],
      resources: { paints: [], clips: [] },
      animations: [],
    },
    {
      idPrefix: options.idPrefix,
      animate: config.animation?.enabled,
      snapshotAt: config.animation?.snapshotAt,
    },
  );
  const child = descriptor.children?.at(-1);
  if (child === undefined || typeof child === 'string')
    throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG subtree descriptor is missing');

  return child;
};

/** 从完整 descriptor、DOM 与 topology 建立 SceneIdentity 元素索引 */
export const buildFullElementIndex = (
  host: SVGSVGElement,
  descriptor: SvgNode,
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  rootElement = host,
): SceneIdentityMap<SVGElement> => {
  const entries: Array<readonly [SceneIdentity, SVGElement]> = [[snapshot.root, rootElement]];
  const topologyByPath = new Map(snapshot.topology.map(node => [topologyPathKey(node.primitivePath), node]));
  const plan = buildRootDescriptorPlan(snapshot, descriptor, config);
  let contentElement: SVGElement = host;
  if (plan.wrappers.length > 0) {
    const outer = host.children[plan.head.length];
    if (!(outer instanceof host.ownerDocument.defaultView!.SVGElement)) {
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG camera wrapper element is missing');
    }

    contentElement = outer;

    for (let index = 1; index < plan.wrappers.length; index += 1) {
      const child = contentElement.firstElementChild;
      if (!(child instanceof host.ownerDocument.defaultView!.SVGElement)) {
        throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG camera wrapper element chain is invalid');
      }

      contentElement = child;
    }
  }

  const visit = (
    primitive: ScenePrimitive,
    primitiveDescriptor: SvgNode,
    element: SVGElement,
    path: PropertyPath,
  ): void => {
    const topology = topologyByPath.get(topologyPathKey(path));
    if (topology === undefined)
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG topology element is missing');

    entries.push([topology.identity, element]);
    if (primitive.type !== 'group') return;

    const content = unwrapPrimitiveContent(primitive, primitiveDescriptor, element, config);
    const children = content.descriptor.children ?? [];
    primitive.children.forEach((child, index) => {
      const childDescriptor: unknown = Reflect.get(children, index);
      const childElement = content.element.childNodes[index];
      if (
        typeof childDescriptor !== 'object' ||
        childDescriptor === null ||
        !(childElement instanceof host.ownerDocument.defaultView!.SVGElement)
      ) {
        throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG group topology element is missing');
      }

      visit(child, childDescriptor as SvgNode, childElement, [...path, 'children', index]);
    });
  };

  snapshot.scene.primitives.forEach((primitive, index) => {
    const primitiveDescriptor: unknown = Reflect.get(plan.primitives, index);
    const element = contentElement.childNodes[index + (plan.wrappers.length === 0 ? plan.head.length : 0)];
    if (
      typeof primitiveDescriptor !== 'object' ||
      primitiveDescriptor === null ||
      !(element instanceof host.ownerDocument.defaultView!.SVGElement)
    ) {
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG root topology element is missing');
    }

    visit(primitive, primitiveDescriptor as SvgNode, element, ['primitives', index]);
  });

  return createSceneIdentityMap(entries);
};

/** 按 subtree identity 复用 occurrence 元素并递归 reconcile group descendants */
const reconcilePrimitiveSubtree = (
  rootElement: SVGElement,
  rootDescriptor: SvgNode,
  subtree: SvgSubtree,
  config: InputRenderRuntimeConfig,
  currentElements: SceneIdentityMap<SVGElement>,
  journal: MutationJournal,
): void => {
  let topologyByPath: ReadonlyMap<string, SvgSubtreeNode> | undefined;
  const visit = (element: SVGElement, descriptor: SvgNode, primitive: ScenePrimitive, path: PropertyPath): void => {
    if (primitive.type !== 'group') {
      reconcileElement(element, descriptor, journal, false);
      return;
    }

    topologyByPath ??= new Map(subtree.topology.map(node => [topologyPathKey(node.primitivePath), node]));
    reconcileElement(element, descriptor, journal, false, new Set(), new Set(), false);

    const content = unwrapPrimitiveContent(primitive, descriptor, element, config);
    const desiredChildren = content.descriptor.children ?? [];
    for (const [index, child] of primitive.children.entries()) {
      const childDescriptor: unknown = Reflect.get(desiredChildren, index);
      const childPath = [...path, 'children', index];
      const topology = topologyByPath.get(topologyPathKey(childPath));
      if (typeof childDescriptor !== 'object' || childDescriptor === null || topology === undefined) {
        throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG subtree topology is incomplete');
      }

      const descriptorNode = childDescriptor as SvgNode;
      const current = content.element.childNodes[index] ?? null;
      const indexed = currentElements.get(topology.identity);
      const candidate =
        indexed !== undefined && indexed.localName === descriptorNode.tag
          ? indexed
          : createSvgElement(element.ownerDocument, descriptorNode);
      if (candidate !== current) {
        const previousNext = candidate.parentNode === content.element ? candidate.nextSibling : null;
        const previousParent = candidate.parentNode;
        journal.mutate(
          () => content.element.insertBefore(candidate, current),
          () => {
            if (previousParent === null) candidate.remove();
            else previousParent.insertBefore(candidate, previousNext);
          },
        );
      }

      visit(candidate, descriptorNode, child, childPath);
    }

    while (content.element.childNodes.length > primitive.children.length) {
      const child = content.element.childNodes[primitive.children.length];
      const next = child.nextSibling;
      journal.mutate(
        () => child.remove(),
        () => content.element.insertBefore(child, next),
      );
    }
  };
  visit(rootElement, rootDescriptor, subtree.primitive, []);
};

/** 把已 materialize 的无动画 subtree 写入候选 SceneIdentity 索引 */
export const indexSubtreeElements = (
  root: SVGElement,
  subtree: SvgSubtree,
  target: SceneIdentityMap<SVGElement>,
): void => {
  const topologyByPath = new Map(subtree.topology.map(node => [topologyPathKey(node.primitivePath), node]));

  const visit = (primitive: ScenePrimitive, element: SVGElement, path: PropertyPath): void => {
    const topology = topologyByPath.get(topologyPathKey(path));
    if (topology === undefined || !target.set(topology.identity, element)) {
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG candidate topology index is invalid');
    }

    if (primitive.type !== 'group') return;

    primitive.children.forEach((child, index) => {
      const childElement = element.childNodes[index];
      if (!(childElement instanceof element.ownerDocument.defaultView!.SVGElement)) {
        throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG candidate group element is missing');
      }

      visit(child, childElement, [...path, 'children', index]);
    });
  };

  visit(subtree.primitive, root, []);
};

/** 从已按顶层 occurrence 分组的 topology 构建相对 subtree */
const buildRootSubtree = (
  snapshot: SceneRuntimeSnapshot,
  index: number,
  rootTopology: ReadonlyArray<SceneOccurrence>,
): SvgSubtree => {
  const topology = rootTopology.map(node =>
    Object.freeze({
      identity: node.identity,
      primitivePath: Object.freeze(node.primitivePath.slice(2)),
    }),
  );
  const root = topology.find(node => node.primitivePath.length === 0);
  const primitive: unknown = Reflect.get(snapshot.scene.primitives, index);
  if (root === undefined || primitive === undefined)
    throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG root subtree topology is missing');

  return Object.freeze({
    root: root.identity,
    primitive: primitive as ScenePrimitive,
    topology: Object.freeze(topology),
  });
};

/**
 * 在 resource/layout/full reconcile 中按 SceneIdentity 保留稳定 primitive occurrence
 * @description resource head 先按 canonical descriptor key 创建或更新，随后切换 primitive consumer，最后才移除多余旧 head；
 *   稳定 key 原地更新时没有 handle 释放，任一后续失败由同一 journal 逆序恢复 resource 与 consumer
 */
export const reconcileFullIdentityDocument = (
  host: SVGSVGElement,
  descriptor: SvgNode,
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  currentElements: SceneIdentityMap<SVGElement>,
  journal: MutationJournal,
  previouslyOwnedAttributes: ReadonlySet<string>,
  previouslyOwnedStyles: ReadonlySet<string>,
): void => {
  reconcileElement(host, descriptor, journal, true, previouslyOwnedAttributes, previouslyOwnedStyles, false);
  const plan = buildRootDescriptorPlan(snapshot, descriptor, config);
  const topologyByRoot = new Map<number, Array<SceneOccurrence>>();
  for (const node of snapshot.topology) {
    const rootIndex = node.primitivePath[1] as number;
    const topology = topologyByRoot.get(rootIndex);
    if (topology === undefined) topologyByRoot.set(rootIndex, [node]);
    else topology.push(node);
  }
  const indexedElements = new Set(
    snapshot.topology.flatMap(node => {
      const element = currentElements.get(node.identity);
      return element === undefined ? [] : [element];
    }),
  );

  for (let index = 0; index < plan.head.length; index += 1) {
    const descriptorNode = plan.head[index];
    const current = host.childNodes[index] ?? null;
    const existing = findElementCandidate(host, index, descriptorNode);
    const candidate = existing ?? createSvgElement(host.ownerDocument, descriptorNode);
    if (candidate !== current) {
      const previousParent = candidate.parentNode;
      const previousNext = candidate.nextSibling;
      journal.mutate(
        () => host.insertBefore(candidate, current),
        () => {
          if (previousParent === null) candidate.remove();
          else previousParent.insertBefore(candidate, previousNext);
        },
      );
    }

    reconcileElement(candidate, descriptorNode, journal, false);
  }

  let contentElement: SVGElement = host;
  const wrapperParents: Array<Readonly<{ parent: SVGElement; child: SVGElement }>> = [];

  for (let index = 0; index < plan.wrappers.length; index += 1) {
    const wrapperDescriptor = plan.wrappers[index];
    const childIndex = index === 0 ? plan.head.length : 0;
    const parentElement = contentElement;
    const current = parentElement.childNodes[childIndex] ?? null;
    const candidate =
      current instanceof host.ownerDocument.defaultView!.SVGElement &&
      !indexedElements.has(current) &&
      current.localName === wrapperDescriptor.tag
        ? current
        : createSvgElement(host.ownerDocument, { ...wrapperDescriptor, children: [] });
    if (candidate !== current) {
      const previousParent = candidate.parentNode;
      const previousNext = candidate.nextSibling;
      journal.mutate(
        () => parentElement.insertBefore(candidate, current),
        () => {
          if (previousParent === null) candidate.remove();
          else previousParent.insertBefore(candidate, previousNext);
        },
      );
    }

    reconcileElement(candidate, { ...wrapperDescriptor, children: [] }, journal, false);
    wrapperParents.push(Object.freeze({ parent: parentElement, child: candidate }));
    contentElement = candidate;
  }

  snapshot.scene.primitives.forEach((_, index) => {
    const descriptorNode: unknown = Reflect.get(plan.primitives, index);
    const subtree = buildRootSubtree(snapshot, index, topologyByRoot.get(index) ?? []);
    if (typeof descriptorNode !== 'object' || descriptorNode === null) {
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'SVG primitive descriptor is invalid');
    }

    const primitiveDescriptor = descriptorNode as SvgNode;
    const childIndex = plan.wrappers.length === 0 ? plan.head.length + index : index;
    const current = contentElement.childNodes[childIndex] ?? null;
    const indexed = currentElements.get(subtree.root);
    const candidate =
      indexed !== undefined && indexed.localName === primitiveDescriptor.tag
        ? indexed
        : createSvgElement(host.ownerDocument, primitiveDescriptor);
    if (candidate !== current) {
      const previousParent = candidate.parentNode;
      const previousNext = candidate.nextSibling;
      journal.mutate(
        () => contentElement.insertBefore(candidate, current),
        () => {
          if (previousParent === null) candidate.remove();
          else previousParent.insertBefore(candidate, previousNext);
        },
      );
    }

    reconcilePrimitiveSubtree(candidate, primitiveDescriptor, subtree, config, currentElements, journal);
  });
  const contentCount = plan.wrappers.length === 0 ? plan.head.length + plan.primitives.length : plan.primitives.length;

  while (contentElement.childNodes.length > contentCount) {
    const child = contentElement.childNodes[contentCount];
    const next = child.nextSibling;
    journal.mutate(
      () => child.remove(),
      () => contentElement.insertBefore(child, next),
    );
  }

  for (const { parent, child: desiredChild } of wrapperParents.toReversed()) {
    if (parent === host) continue;

    for (const child of Array.from(parent.childNodes)) {
      if (child === desiredChild) continue;

      const next = child.nextSibling;
      journal.mutate(
        () => child.remove(),
        () => parent.insertBefore(child, next),
      );
    }
  }

  if (plan.wrappers.length > 0) {
    const desiredTopCount = plan.head.length + 1;

    while (host.childNodes.length > desiredTopCount) {
      const child = host.childNodes[desiredTopCount];
      const next = child.nextSibling;
      journal.mutate(
        () => child.remove(),
        () => host.insertBefore(child, next),
      );
    }
  }
};

/** 从本次插入的子树生成 SVG 绑定所需的局部路径，不读取全帧拓扑 */
export const svgPatchSubtree = (patch: Extract<SceneOutputPatch, { kind: 'update' | 'insert' }>): SvgSubtree => {
  const subtree =
    patch.kind === 'insert'
      ? patch.subtree
      : {
          primitive: patch.primitive.type === 'group' ? { ...patch.primitive, children: [] } : patch.primitive,
          identities: [patch],
        };
  const topology: Array<SvgSubtreeNode> = [];
  const visit = (primitive: ScenePrimitive, primitivePath: PropertyPath) => {
    const { identity } = subtree.identities[topology.length];
    topology.push({ identity, primitivePath });
    if (primitive.type === 'group')
      primitive.children.forEach((child, i) => visit(child, [...primitivePath, 'children', i]));
  };
  visit(subtree.primitive, []);
  return { root: subtree.identities[0].identity, primitive: subtree.primitive, topology };
};
