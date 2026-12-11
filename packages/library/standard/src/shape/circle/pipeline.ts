import type { IRPath, IRTarget } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';

import { DEFAULT_SHAPE_CLOSED, SHAPE_PATH_KEYS, shapeAngles, shapeBoxGeometry } from '../_shared';
import { CircleFitSchema } from './schema';
import type { IRCircle } from './schema';

const DEFAULT_CIRCLE_FIT = CircleFitSchema.parse(undefined);

/**
 * 将圆形 IR 下沉为单一 Core Path
 * @description 根据几何分支解析圆心与半径（边界盒分支缺省按 `'contain'` 拟合），输出由 `move` 与 `circlePath` 组成的路径；若输入提供了角度对，则附带展开后的起止角与闭合策略（缺省为 `'chord'`）
 * @param source 圆形的持久化 IR 输入
 * @returns 等价的 Core `IRPath`
 */
export const lowerCircle = (source: IRCircle): IRPath => {
  let center: IRTarget;
  let radius: number;
  if ('radius' in source) {
    center = source.center;
    radius = source.radius;
  } else if ('diameter' in source) {
    center = source.center;
    radius = source.diameter / 2;
  } else if ('from' in source) {
    center = [(source.from[0] + source.to[0]) / 2, (source.from[1] + source.to[1]) / 2];
    radius = Math.hypot(source.to[0] - source.from[0], source.to[1] - source.from[1]) / 2;
  } else {
    const box = shapeBoxGeometry(source);
    center = box.center;
    radius =
      ((source.fit ?? DEFAULT_CIRCLE_FIT) === 'cover'
        ? Math.max(box.width, box.height)
        : Math.min(box.width, box.height)) / 2;
  }

  const angles = shapeAngles(source);

  return {
    ...pickDefined(source, SHAPE_PATH_KEYS),
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: center },
      {
        type: 'step',
        kind: 'circlePath',
        radius,
        ...(angles ? { ...angles, closed: source.closed ?? DEFAULT_SHAPE_CLOSED } : {}),
      },
    ],
  };
};
