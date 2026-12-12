import type { IRPath, IRTarget } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';

import { DEFAULT_SHAPE_CLOSED, SHAPE_PATH_KEYS, shapeAngles, shapeBoxGeometry } from '../_shared';
import type { IREllipse } from './schema';

/**
 * 将椭圆 IR 下沉为单一 Core Path
 * @description 根据几何分支解析中心与水平、垂直半轴，输出由 `move` 与 `ellipsePath` 组成的路径；若输入提供了角度对，则附带展开后的起止角与闭合策略（缺省为 `'chord'`）
 * @param source 椭圆的持久化 IR 输入
 * @returns 等价的 Core `IRPath`
 */
export const lowerEllipse = (source: IREllipse): IRPath => {
  let center: IRTarget;
  let radius: { x: number; y: number };
  if ('radius' in source) {
    center = source.center;
    radius = source.radius;
  } else if ('diameterX' in source) {
    center = source.center;
    radius = { x: source.diameterX / 2, y: source.diameterY / 2 };
  } else {
    const box = shapeBoxGeometry(source);
    center = box.center;
    radius = { x: box.width / 2, y: box.height / 2 };
  }

  const angles = shapeAngles(source);

  return {
    ...pickDefined(source, SHAPE_PATH_KEYS),
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: center },
      {
        type: 'step',
        kind: 'ellipsePath',
        radius,
        ...(angles ? { ...angles, closed: source.closed ?? DEFAULT_SHAPE_CLOSED } : {}),
      },
    ],
  };
};
