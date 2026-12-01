import { computeSceneTextBounds, getPathArrowPlacement } from '@retikz/core';
import type { Scene, SceneClipPath, ScenePrimitive } from '@retikz/core';
import { DEG_TO_RAD } from '@retikz/math';

import { resolveSceneResourceMap } from '../shared';
import { applyPrimAnimations } from './animate';
import { applySceneCamera } from './camera';
import { applyTransform, buildClipPath, buildPath, roundedRectPath } from './path-geometry';
import type { DrawOptions } from './types';

/** hitTest 命中点（Scene user units 坐标系） */
export type HitPoint = {
  /** Scene user units 横坐标 */
  x: number;
  /** Scene user units 纵坐标 */
  y: number;
};

/** hitTest 选项 */
export type HitTestOptions = Pick<DrawOptions, 'time' | 'rootAnimationTime' | 'resolvePrimAnimation'> & {
  /**
   * 描边命中容差（user units）
   * @description fill='none' / 透明填充的图元只有描边线可命中；判定时按 strokeTolerance 加宽描边宽度。
   *   缺省按图元自身 strokeWidth/2
   */
  strokeTolerance?: number;
  /** 路径构建与点测使用的宿主 2D context */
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

  const hasStroke = prim.stroke !== undefined && prim.stroke !== 'none';
  if (!hasStroke) return false;

  const halfWidth = strokeTolerance ?? (prim.strokeWidth ?? 1) / 2;
  if (halfWidth <= 0) return false;

  ctx.lineWidth = 2 * halfWidth;

  return ctx.isPointInStroke(point.x, point.y);
};

/** 点是否落在 group 的裁剪区内（无裁剪 → 恒 true；裁剪资源缺失 → 按不裁处理） */
const insideClip = (ctx: CanvasRenderingContext2D, path: SceneClipPath | undefined, point: HitPoint): boolean => {
  if (path === undefined) return true;
  buildClipPath(ctx, path);
  return ctx.isPointInPath(point.x, point.y, path.fillRule);
};

/**
 * Canvas 命中测试：把 Scene 坐标点定位到最上层 id-bearing 图元
 * @description 逆 z-order（后画的在上）重走 Scene，复用 drawScene 几何 + 原生 isPointInPath（填充区）/
 *   isPointInStroke（描边线，按 strokeTolerance 加宽）判定；命中即返回该图元或其最近 id-bearing 祖先（group）
 *   的 id，空白处返回 null。函数不进 IR、纯 runtime 定位层
 */
export const hitTest = (scene: Scene, point: HitPoint, options: HitTestOptions): string | null => {
  const resourceMap = resolveSceneResourceMap(scene);
  const { context2d: ctx, strokeTolerance } = options;
  // 逆 z-order：后画的在上，先测最后画的；命中即返回最近 id-bearing 祖先 id。
  const walk = (prim: ScenePrimitive, nearestId: string | undefined, isResourceContent = false): string | null => {
    if (!prim.animations?.length) return walkGeometry(prim, nearestId, isResourceContent);
    const resolution = options.resolvePrimAnimation?.(prim.id ?? nearestId);
    const time = resolution?.mode === 'at' ? resolution.time : options.time;
    if (time === undefined || resolution?.mode === 'skip') return walkGeometry(prim, nearestId, isResourceContent);
    ctx.save();
    try {
      const sampled = applyPrimAnimations(ctx, prim, time, {
        includeNonAutoplay: resolution?.mode === 'at' && resolution.includeNonAutoplay,
        warn: () => {},
      });
      return walkGeometry(sampled, nearestId, isResourceContent);
    } finally {
      ctx.restore();
    }
  };
  const walkGeometry = (
    prim: ScenePrimitive,
    nearestId: string | undefined,
    isResourceContent: boolean,
  ): string | null => {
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
          (spec.markerWidth * (prim.strokeWidth ?? 1)) / spec.baseSize,
          (spec.markerHeight * (prim.strokeWidth ?? 1)) / spec.baseSize,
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
    return hitPrim(ctx, prim, point, strokeTolerance) ? (selfId ?? null) : null;
  };

  const cameraTime = options.rootAnimationTime ?? options.time;
  ctx.save();
  try {
    if (cameraTime !== undefined) applySceneCamera(ctx, scene, cameraTime);
    for (let i = scene.primitives.length - 1; i >= 0; i--) {
      const result = walk(scene.primitives[i], undefined);
      if (result !== null) return result;
    }

    return null;
  } finally {
    ctx.restore();
  }
};
