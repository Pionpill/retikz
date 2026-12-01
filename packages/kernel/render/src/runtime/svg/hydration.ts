import type { HydrationController, HydrationTarget } from '../../hydration';
import {
  createContextBuilder,
  createHydrationController,
  createSvgAnimationControls,
  resolvePointViaLayout,
} from '../../hydration';
import type { InputRenderRuntimeConfig } from '../config';
import { mergeRenderHandlers } from '../handlers';
import type { SceneRuntimeSnapshot } from '../scene-frame';
import type { SceneIdentityMap } from '../shared';
import { createPublicIdPrimitivePathMap, createSceneIdentityMap, createSemanticOwnerPublicIdMap } from '../shared';
import { groupSvgWaapiElements } from './animation';

/** 创建与当前 SVG DOM、handlers 和动画控制器对应的 hydration */
export const createSvgHydration = (
  host: SVGSVGElement,
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  elements: SceneIdentityMap<SVGElement>,
  grouped?: ReturnType<typeof groupSvgWaapiElements>,
): HydrationController | undefined => {
  const handlers = mergeRenderHandlers(config);
  if (Object.keys(handlers).length === 0) return undefined;

  const scene = snapshot.scene;
  const targets = new WeakMap<Element, HydrationTarget>();
  const publicIdByOwner = createSemanticOwnerPublicIdMap(snapshot.topology);
  const primitivePathsByPublicId = createPublicIdPrimitivePathMap(snapshot.topology, publicIdByOwner);
  const animationElementsByIdentity = createSceneIdentityMap(
    (grouped ?? groupSvgWaapiElements(host, snapshot, elements)).occurrences.map(
      group => [group.identity, group.elements] as const,
    ),
  );
  const animationElementsByPublicId = new Map<string, Set<Element>>();

  for (const node of snapshot.topology) {
    const element = elements.get(node.identity);
    if (element === undefined) continue;

    const publicId = node.publicId ?? publicIdByOwner.get(node.semanticOwner);
    targets.set(
      element,
      Object.freeze({
        identity: node.identity,
        semanticOwner: node.semanticOwner,
        ...(publicId === undefined ? {} : { publicId }),
      }),
    );
    if (publicId !== undefined) {
      const owned = animationElementsByPublicId.get(publicId) ?? new Set<Element>();
      owned.add(element);

      for (const descriptor of animationElementsByIdentity.get(node.identity) ?? []) owned.add(descriptor);
      animationElementsByPublicId.set(publicId, owned);
    }
  }

  /** 从事件 target 上溯到 会话拓扑已索引的 occurrence 元素 */
  const locateElement = (event: Event): Element | null => {
    let element = event.target instanceof Element ? event.target : null;

    while (element !== null) {
      if (targets.has(element)) return element;
      if (element === host) return null;
      element = element.parentElement;
    }

    return null;
  };

  return createHydrationController(
    host,
    handlers,
    event => {
      const element = locateElement(event);
      return element === null ? null : (targets.get(element) ?? null);
    },
    createContextBuilder({
      renderer: 'svg',
      root: host,
      scene,
      resolvePrimitivePaths: id => primitivePathsByPublicId.get(id),
      resolveElement: locateElement,
      resolvePoint: resolvePointViaLayout(host, scene.layout),
      makeAnimation: id =>
        createSvgAnimationControls(host, id, publicId => [...(animationElementsByPublicId.get(publicId) ?? [])]),
    }),
  );
};
