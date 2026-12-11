import type { IRPath, IRTarget } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';

import { SHAPE_PATH_KEYS } from '../_shared';
import type { IRRectangle } from './schema';

/**
 * 将矩形 IR 下沉为单一 Core Path
 * @description 按几何分支解析矩形的对角顶点 `from` 与 `to`，输出由 `move` 与 `rectangle` 步骤组成的路径；若指定了 `cornerRadius`，则将其从宿主路径移至 `rectangle` 步骤上生效
 * @param source 矩形或正方形的持久化 IR 输入
 * @returns 等价的 Core `IRPath`
 */
export const lowerRectangle = (source: IRRectangle): IRPath => {
  const { cornerRadius: _cornerRadius, ...pathProperties } = pickDefined(source, SHAPE_PATH_KEYS);
  void _cornerRadius;
  let from: IRTarget;
  let to: IRTarget;
  if ('corner2' in source) {
    from = source.corner1;
    to = source.corner2;
  } else if ('center' in source) {
    const width = 'side' in source ? source.side : source.width;
    const height = 'side' in source ? source.side : source.height;
    from = [source.center[0] - width / 2, source.center[1] - height / 2];
    to = [source.center[0] + width / 2, source.center[1] + height / 2];
  } else {
    from = source.corner1;
    to = [from[0] + source.width, from[1] + source.height];
  }

  return {
    ...pathProperties,
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: from },
      {
        type: 'step',
        kind: 'rectangle',
        from,
        to,
        ...(source.cornerRadius === undefined ? {} : { cornerRadius: source.cornerRadius }),
      },
    ],
  };
};
