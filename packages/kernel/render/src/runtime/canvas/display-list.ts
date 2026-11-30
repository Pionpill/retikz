import type { ScenePrimitive } from '@retikz/core';
import { calculatePathBounds } from '@retikz/core';
import type { SceneCommit, SceneIdentity } from '@retikz/reconciler';

import type { RenderSceneFrame, SceneRuntimeSnapshot } from '../scene-frame';
import { createSceneIdentityMap } from '../shared';

/** Canvas 局部重绘使用的 Scene 坐标包围盒 */
export type CanvasBounds = Readonly<{ x: number; y: number; width: number; height: number }>;

/** 顶层稳定 occurrence 与其保守绘制范围 */
export type CanvasDisplayItem = Readonly<{
  /** 顶层 occurrence 的稳定 Runtime identity */
  identity: SceneIdentity;
  /** 当前 lineage 中的顶层 primitive */
  primitive: ScenePrimitive;
  /** 覆盖 stroke、shadow 与 transform 的保守失效范围 */
  bounds: CanvasBounds;
}>;

const unionBounds = (left: CanvasBounds | undefined, right: CanvasBounds): CanvasBounds => {
  if (left === undefined) return right;

  const x = Math.min(left.x, right.x);
  const y = Math.min(left.y, right.y);
  const maxX = Math.max(left.x + left.width, right.x + right.width);
  const maxY = Math.max(left.y + left.height, right.y + right.height);

  return { x, y, width: maxX - x, height: maxY - y };
};

const expandBounds = (bounds: CanvasBounds, amount: number): CanvasBounds => ({
  x: bounds.x - amount,
  y: bounds.y - amount,
  width: bounds.width + amount * 2,
  height: bounds.height + amount * 2,
});

/** 计算可安全局部重绘的保守 ink bounds，不可证明时返回 undefined 触发 full */
const primitiveBounds = (primitive: ScenePrimitive): CanvasBounds | undefined => {
  const candidate = primitive as ScenePrimitive & Readonly<Record<string, unknown>>;
  if (
    Reflect.get(candidate, 'shadow') !== undefined ||
    Reflect.get(candidate, 'clipRef') !== undefined ||
    Reflect.get(candidate, 'arrowStart') !== undefined ||
    Reflect.get(candidate, 'arrowEnd') !== undefined ||
    (primitive.animations?.length ?? 0) > 0
  ) {
    return undefined;
  }

  if (primitive.type === 'group') {
    if ((primitive.transforms?.length ?? 0) > 0) return undefined;

    let bounds: CanvasBounds | undefined;

    for (const child of primitive.children) {
      const childBounds = primitiveBounds(child);
      if (childBounds === undefined) return undefined;
      bounds = unionBounds(bounds, childBounds);
    }

    return bounds;
  }

  let bounds: CanvasBounds;

  switch (primitive.type) {
    case 'rect':
      bounds = { x: primitive.x, y: primitive.y, width: primitive.width, height: primitive.height };
      break;
    case 'ellipse':
      bounds = {
        x: primitive.cx - primitive.rx,
        y: primitive.cy - primitive.ry,
        width: primitive.rx * 2,
        height: primitive.ry * 2,
      };
      if (primitive.rotate !== undefined && primitive.rotate !== 0) return undefined;

      break;
    case 'text': {
      const x =
        primitive.align === 'middle'
          ? primitive.x - primitive.measuredWidth / 2
          : primitive.align === 'end'
            ? primitive.x - primitive.measuredWidth
            : primitive.x;
      const y =
        primitive.baseline === 'top'
          ? primitive.y
          : primitive.baseline === 'middle'
            ? primitive.y - primitive.measuredHeight / 2
            : primitive.y - primitive.measuredHeight;
      bounds = expandBounds(
        { x, y, width: primitive.measuredWidth, height: primitive.measuredHeight },
        primitive.fontSize,
      );
      break;
    }
    case 'path': {
      const path = calculatePathBounds(primitive.commands);
      if (!path) return undefined;
      bounds = path;
      break;
    }
  }

  const strokeWidth = Reflect.get(candidate, 'strokeWidth');
  const strokeExpansion =
    typeof strokeWidth === 'number' && Number.isFinite(strokeWidth)
      ? primitive.type === 'path'
        ? strokeWidth * 5
        : strokeWidth
      : 0;

  return expandBounds(bounds, strokeExpansion);
};

/** 按 primitivePath 建立顶层 display list，不依赖 topology 数组排列 */
export const buildDisplayList = (snapshot: SceneRuntimeSnapshot): ReadonlyArray<CanvasDisplayItem> | undefined => {
  if (
    snapshot.scene.resources.paints.length > 0 ||
    snapshot.scene.resources.clips.length > 0 ||
    snapshot.scene.animations.length > 0
  )
    return undefined;

  const topologyByIndex = new Map(
    snapshot.topology.flatMap(node =>
      node.primitivePath.length === 2 ? ([[node.primitivePath[1], node]] as const) : [],
    ),
  );
  if (topologyByIndex.size !== snapshot.scene.primitives.length) return undefined;

  const items: Array<CanvasDisplayItem> = [];

  for (let index = 0; index < snapshot.scene.primitives.length; index += 1) {
    const primitive = snapshot.scene.primitives[index];
    const node = topologyByIndex.get(index);
    const bounds = primitiveBounds(primitive);
    if (node === undefined || bounds === undefined) return undefined;

    items.push(Object.freeze({ identity: node.identity, primitive, bounds }));
  }

  return Object.freeze(items);
};

export const boundsIntersect = (left: CanvasBounds, right: CanvasBounds): boolean =>
  left.x <= right.x + right.width &&
  left.x + left.width >= right.x &&
  left.y <= right.y + right.height &&
  left.y + left.height >= right.y;

/** 把稳定顶层 update Patch 解释为候选 display list 与新旧 dirty union */
export const prepareDisplayListUpdate = (
  current: ReadonlyArray<CanvasDisplayItem> | undefined,
  patch: Extract<SceneCommit, { kind: 'patch' }> | undefined,
  rootOf: ReturnType<RenderSceneFrame['prepare']>['rootOf'],
): Readonly<{ items: ReadonlyArray<CanvasDisplayItem>; dirty: CanvasBounds }> | undefined => {
  if (current === undefined || patch === undefined || patch.patches.length === 0) return undefined;
  if (!patch.patches.every(outputPatch => outputPatch.kind === 'update')) return undefined;

  const byIdentity = createSceneIdentityMap(current.map((item, index) => [item.identity, index] as const));
  const candidate = [...current];
  let dirty: CanvasBounds | undefined;

  for (const outputPatch of patch.patches) {
    const { binding, primitive } = rootOf(outputPatch.identity);
    const index = byIdentity.get(binding.identity);
    const bounds = primitiveBounds(primitive);
    if (index === undefined || bounds === undefined) return undefined;

    const previous = candidate[index];
    candidate[index] = Object.freeze({
      identity: binding.identity,
      primitive,
      bounds,
    });
    dirty = unionBounds(dirty, unionBounds(previous.bounds, bounds));
  }

  return dirty === undefined ? undefined : Object.freeze({ items: Object.freeze(candidate), dirty });
};
