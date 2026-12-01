import type { ScenePrimitive } from '@retikz/core';
import { encodePropertyPath } from '@retikz/foundation';
import type { PropertyPath } from '@retikz/foundation';

import { hitTest } from '../../canvas/dom';
import { RetikzRenderError, RetikzRenderErrorCode } from '../../error';
import type { HydrationController, HydrationTarget } from '../../hydration';
import { createClockAnimationControls, createContextBuilder, createHydrationController } from '../../hydration';
import { mergeCanvasAnimationEventHandlers } from '../../hydration/internal';
import { prepareRuntimeSceneContent, readOccurrenceAnimationIndex } from '../../shared';
import type { InputRenderRuntimeConfig } from '../config';
import { mergeRenderHandlers } from '../handlers';
import type { SceneRuntimeSnapshot } from '../scene-frame';
import { createPublicIdPrimitivePathMap, createSemanticOwnerPublicIdMap } from '../shared';
import type { CanvasAnimationState } from './animation';
import { primitiveAtPath } from './scene';

const resolveCanvasPoint = (
  host: HTMLCanvasElement,
  snapshot: SceneRuntimeSnapshot,
  event: Event,
): { x: number; y: number } | undefined => {
  const mouse = event as MouseEvent;
  if (typeof mouse.clientX !== 'number') return undefined;

  const bounds = host.getBoundingClientRect();
  const layout = snapshot.scene.layout;
  const scale = Math.min(bounds.width / layout.width, bounds.height / layout.height);
  if (!Number.isFinite(scale) || scale <= 0) return undefined;

  return {
    x: (mouse.clientX - bounds.left - (bounds.width - layout.width * scale) / 2) / scale + layout.x,
    y: (mouse.clientY - bounds.top - (bounds.height - layout.height * scale) / 2) / scale + layout.y,
  };
};

/** 创建与当前 snapshot、handlers、per-id animation 对应的 Canvas hydration */
export const createCanvasHydration = (
  host: HTMLCanvasElement,
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  animation: CanvasAnimationState | undefined,
): HydrationController | undefined => {
  const scene = snapshot.scene;
  const tracksByPrimitive = readOccurrenceAnimationIndex(scene);
  const userHandlers = mergeRenderHandlers(config);
  if (tracksByPrimitive.size === 0 && Object.keys(userHandlers).length === 0) return undefined;

  const topologyByPath = new Map(snapshot.topology.map(node => [encodePropertyPath(node.primitivePath), node]));
  const publicIdByOwner = createSemanticOwnerPublicIdMap(snapshot.topology);
  // ⚡复用 Scene 的轨道索引，不为事件收集复制图元或改写 id
  const handlers = mergeCanvasAnimationEventHandlers(userHandlers, visit => {
    if (tracksByPrimitive.size === 0) return;
    for (const node of snapshot.topology) {
      const primitive = primitiveAtPath(snapshot, node.primitivePath);
      if (primitive === undefined) continue;
      const tracks = tracksByPrimitive.get(primitive);
      if (tracks === undefined) continue;
      let hostId = node.publicId ?? publicIdByOwner.get(node.semanticOwner) ?? primitive.id;
      // 无有效 id 的子图元沿用最近的组宿主；资源中的局部 id 不覆盖使用处
      for (let length = node.primitivePath.length - 2; hostId === undefined && length > 0; length -= 2) {
        const path = node.primitivePath.slice(0, length);
        const parent = topologyByPath.get(encodePropertyPath(path))!;
        hostId = parent.publicId ?? publicIdByOwner.get(parent.semanticOwner) ?? primitiveAtPath(snapshot, path)?.id;
      }
      visit(hostId, tracks);
    }
  });
  if (Object.keys(handlers).length === 0) return undefined;

  const primitivePathsByPublicId = createPublicIdPrimitivePathMap(snapshot.topology, publicIdByOwner);
  const targets = new Map<string, HydrationTarget>();

  const stamp = (primitive: ScenePrimitive, path: PropertyPath): ScenePrimitive => {
    const token = encodePropertyPath(path);
    const topology = topologyByPath.get(token);
    if (topology === undefined)
      throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'Canvas hydration topology is incomplete');

    targets.set(
      token,
      Object.freeze({
        identity: topology.identity,
        semanticOwner: topology.semanticOwner,
        ...(topology.publicId === undefined && publicIdByOwner.get(topology.semanticOwner) === undefined
          ? {}
          : { publicId: topology.publicId ?? publicIdByOwner.get(topology.semanticOwner) }),
      }),
    );

    return {
      ...primitive,
      id: token,
      ...(primitive.type === 'group'
        ? { children: primitive.children.map((child, index) => stamp(child, [...path, 'children', index])) }
        : {}),
    };
  };

  const hitScene = prepareRuntimeSceneContent({
    ...scene,
    primitives: snapshot.scene.primitives.map((primitive, index) => stamp(primitive, ['primitives', index])),
  });

  const locateTarget = (event: Event): HydrationTarget | null => {
    const point = resolveCanvasPoint(host, snapshot, event);
    const context = host.getContext('2d') ?? undefined;
    context?.setTransform(1, 0, 0, 1, 0, 0);
    if (point === undefined) return null;

    const token = hitTest(hitScene, point, {
      context2d: context,
      time: animation?.controls.time ?? config.animation?.snapshotAt,
      rootAnimationTime: animation?.rootTime(),
      resolvePrimAnimation: animation && (id => animation.sampleTarget(id === undefined ? undefined : targets.get(id))),
    });

    return token === null ? null : (targets.get(token) ?? null);
  };

  return createHydrationController(
    host,
    handlers,
    locateTarget,
    createContextBuilder({
      renderer: 'canvas',
      root: host,
      scene,
      resolvePrimitivePaths: id => primitivePathsByPublicId.get(id),
      resolveElement: () => null,
      resolvePoint: event => resolveCanvasPoint(host, snapshot, event) ?? null,
      makeAnimation: id => animation?.makeHydrationControlsForPublicId(id) ?? createClockAnimationControls(undefined),
    }),
    'canvas',
  );
};
