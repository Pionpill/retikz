import { computeSceneTextBounds, getPathArrowPlacement } from '@retikz/core';
import type { Scene, SceneClipPath, ScenePrimitive } from '@retikz/core';
import { DEG_TO_RAD } from '@retikz/math';

import { resolveSceneResourceMap } from '../_shared';
import { applyTransform, buildClipPath, buildPath, roundedRectPath } from './path-geometry';

/** 命中测试坐标点（场景坐标系） */
export type HitPoint = {
  /** 场景横坐标 */
  x: number;
  /** 场景纵坐标 */
  y: number;
};

/** 命中测试配置 */
export type HitTestOptions = {
  /**
   * 描边命中容差（绘图坐标单位）
   * @description 指定描边命中判定的半宽（总判定宽度为 `2 * strokeTolerance`）；省略时取图元 `strokeWidth / 2`
   */
  strokeTolerance?: number;
  /** 用于构建路径并执行点测的宿主 2D 绘图上下文 */
  context2d: CanvasRenderingContext2D;
};

/** 在当前变换下构建图元点测路径；文本使用基础契约的已度量矩形 */
const buildPrimPath = (ctx: CanvasRenderingContext2D, prim: ScenePrimitive): boolean => {
  switch (prim.type) {
    case 'rect':
      roundedRectPath(ctx, prim.x, prim.y, prim.width, prim.height, prim.cornerRadius);
      return true;
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(prim.cx, prim.cy, prim.rx, prim.ry, (prim.rotate ?? 0) * DEG_TO_RAD, 0, Math.PI * 2);
      return true;
    case 'path':
      buildPath(ctx, prim.commands);
      return true;
    case 'text': {
      const bounds = computeSceneTextBounds(prim);
      ctx.beginPath();
      ctx.rect(bounds.x, bounds.y, bounds.width, bounds.height);
      return true;
    }
    case 'group':
      return false;
  }
};

/** 该图元的填充是否可命中（fill 存在且非 'none'） */
const hasFill = (prim: ScenePrimitive): boolean => {
  if (prim.type === 'group') return false;
  if (prim.type === 'text')
    return prim.fill !== 'none' || prim.lines.some(line => line.fill !== undefined && line.fill !== 'none');
  const { fill } = prim;
  return fill !== undefined && fill !== 'none';
};

/**
 * 单图元点测：在当前 transform 栈下构建几何，先填充区（hasFill）再描边线判定
 * @description 描边半宽 = strokeTolerance ?? strokeWidth/2；context isPointInStroke 用 lineWidth/2 作半宽，故 lineWidth = 2×半宽
 */
const hitPrim = (
  ctx: CanvasRenderingContext2D,
  prim: ScenePrimitive,
  point: HitPoint,
  strokeTolerance: number | undefined,
): boolean => {
  if (!buildPrimPath(ctx, prim)) return false;
  if (hasFill(prim) && ctx.isPointInPath(point.x, point.y, prim.type === 'path' ? prim.fillRule : undefined))
    return true;
  if (prim.type === 'text' || prim.type === 'group') return false;

  const hasStroke =
    prim.stroke !== undefined && prim.stroke !== 'none' && (prim.strokeWidth === undefined || prim.strokeWidth > 0);
  if (!hasStroke) return false;

  const halfWidth = strokeTolerance ?? (prim.strokeWidth ?? ctx.lineWidth) / 2;
  if (!(halfWidth > 0)) return false;

  ctx.save();
  ctx.lineWidth = 2 * halfWidth;
  ctx.lineCap = prim.lineCap ?? 'butt';
  ctx.lineJoin = prim.lineJoin ?? 'miter';
  ctx.setLineDash(prim.dashPattern ?? []);
  ctx.lineDashOffset = prim.dashOffset ?? 0;

  const hit = ctx.isPointInStroke(point.x, point.y);
  ctx.restore();
  return hit;
};

/** 判断点是否落在分组裁剪区内（无裁剪或资源缺失时返回 `true`） */
const insideClip = (ctx: CanvasRenderingContext2D, path: SceneClipPath | undefined, point: HitPoint): boolean => {
  if (path === undefined) return true;
  buildClipPath(ctx, path);
  return ctx.isPointInPath(point.x, point.y, path.fillRule);
};

/**
 * 在场景坐标系中执行 Canvas 命中测试，返回最上层带有 `id` 的图元或其祖先 ID
 * @description 按渲染逆序（后绘制的在上）遍历场景，依次检测填充区与描边区；未命中任何带 ID 图元时返回 `null`
 * @param scene 待测试的场景对象
 * @param point 场景坐标系中的目标点
 * @param options 2D 上下文与可选描边容差配置
 * @returns 命中的元素 ID；空白区域返回 `null`
 */
export const hitTest = (scene: Scene, point: HitPoint, options: HitTestOptions): string | null => {
  const resourceMap = resolveSceneResourceMap(scene);
  const { context2d: ctx, strokeTolerance } = options;
  // 按渲染逆序从上往下测试，命中即返回最近的带 ID 祖先
  const walk = (prim: ScenePrimitive, nearestId: string | undefined, isResourceContent = false): string | null => {
    if (prim.pointerEvents === 'none') return null;

    const selfId = isResourceContent ? nearestId : (prim.id ?? nearestId);
    if (prim.type === 'group') {
      ctx.save();

      for (const transform of prim.transforms ?? []) applyTransform(ctx, transform);
      const resource = prim.clipRef !== undefined ? resourceMap.get(prim.clipRef) : undefined;
      const path = resource?.kind === 'clip' ? resource.path : undefined;
      if (!insideClip(ctx, path, point)) {
        ctx.restore();
        return null;
      }

      let result: string | null = null;

      for (let i = prim.children.length - 1; i >= 0; i--) {
        result = walk(prim.children[i], selfId, isResourceContent);
        if (result !== null) break;
      }

      ctx.restore();

      return result;
    }

    if (prim.type === 'path') {
      const arrowStrokeWidth = prim.strokeWidth ?? 1;
      if (arrowStrokeWidth > 0) {
        for (const [spec, end] of [
          [prim.arrowEnd, 'end'],
          [prim.arrowStart, 'start'],
        ] as const) {
          if (!spec) continue;
          const placement = getPathArrowPlacement(prim.commands, end);
          if (!placement) continue;
          ctx.save();
          ctx.translate(placement.vertex[0], placement.vertex[1]);
          ctx.rotate(placement.angle);
          ctx.scale(
            (spec.markerWidth * arrowStrokeWidth) / spec.baseSize,
            (spec.markerHeight * arrowStrokeWidth) / spec.baseSize,
          );
          ctx.translate(-spec.refX, -spec.baseSize / 2);
          let result: string | null = null;
          for (let index = spec.marker.length - 1; index >= 0; index--) {
            result = walk(spec.marker[index], selfId, true);
            if (result !== null) break;
          }
          ctx.restore();
          if (result !== null) return result;
        }
      }
    }
    return hitPrim(ctx, prim, point, strokeTolerance) ? (selfId ?? null) : null;
  };

  for (let i = scene.primitives.length - 1; i >= 0; i--) {
    const result = walk(scene.primitives[i], undefined);
    if (result !== null) return result;
  }

  return null;
};
