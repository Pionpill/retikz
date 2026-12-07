import type { ScenePrimitive, ScenePrimitiveBase } from '@retikz/core';

/** 仅在组装本轮绘制输出时附加策略，不改变缓存图元 */
export const applyPrimitiveParticipation = (
  primitives: Array<ScenePrimitive>,
  paintOnly: ScenePrimitiveBase['paintOnly'],
  pointerEvents: ScenePrimitiveBase['pointerEvents'],
): Array<ScenePrimitive> =>
  paintOnly || pointerEvents
    ? primitives.map(primitive => ({
        ...primitive,
        ...(paintOnly ? { paintOnly } : {}),
        ...(pointerEvents ? { pointerEvents } : {}),
      }))
    : primitives;
