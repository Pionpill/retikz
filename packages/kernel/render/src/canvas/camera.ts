import type { Scene } from '@retikz/core';

import { evaluateTrack, isAutoplayTrigger } from '../animation';

/**
 * 在 ctx 上施加 scene 根镜头变换；无镜头则不动
 * @description 与 SVG wrapCamera 对齐：遍历**全部** viewBox track 并按数组序逐层叠加（非只取首个）；只施加
 *   **自动播**（load / 缺省）track，manual / visible / onEvent 镜头不随共享时钟自动播（trigger 语义，
 *   交 per-id 激活路径）。在绘制所有 prim 之前应用（caller 的 ctx.save/restore 作用域内）
 */
export const applySceneCamera = (ctx: CanvasRenderingContext2D, scene: Scene, time: number): void => {
  const { x: lx, y: ly, width: lw, height: lh } = scene.layout;

  for (const track of scene.animations) {
    if (track.property !== 'viewBox' || !isAutoplayTrigger(track)) continue;

    const result = evaluateTrack(track, time);
    if (!result || !Array.isArray(result.value)) continue;

    const [vx, vy, vw, vh] = result.value as Array<number>;
    if (!vw || !vh) continue;

    const sx = lw / vw;
    const sy = lh / vh;
    ctx.translate(lx - sx * vx, ly - sy * vy);
    ctx.scale(sx, sy);
  }
};
