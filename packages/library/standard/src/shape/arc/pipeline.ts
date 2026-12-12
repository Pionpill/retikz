import type { IRPath } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';

import { SHAPE_PATH_KEYS, shapeAngles } from '../_shared';
import { ArcSchema } from './schema';
import type { IRArc } from './schema';

const DEFAULT_ARC_CLOSE = ArcSchema.shape.close.parse(undefined);

/**
 * 将圆弧或椭圆弧 IR 下沉为单一 Core Path
 * @description 将两项角度字段展开为起止角后，先移动到 `center`；当 `close` 为 `'open'`（缺省值）时输出开放的 `arc` 步骤，为 `'chord'` 或 `'sector'` 时按半径类型输出闭合的 `circlePath` 或 `ellipsePath` 步骤，并将 `label` 附着在弧段步骤而非宿主路径上
 * @param source 圆弧或椭圆弧的持久化 IR 输入
 * @returns 等价的 Core `IRPath`
 */
export const lowerArc = (source: IRArc): IRPath => {
  const angles = shapeAngles(source);
  const close = source.close ?? DEFAULT_ARC_CLOSE;
  const { label: _hostLabel, ...properties } = pickDefined(source, SHAPE_PATH_KEYS);
  void _hostLabel;
  const { label, center, radius } = source;
  const arcLabel = label === undefined ? {} : { label };

  return {
    ...properties,
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: center },
      close === 'open'
        ? { type: 'step', kind: 'arc', center, radius, ...angles, ...arcLabel }
        : typeof radius === 'number'
          ? { type: 'step', kind: 'circlePath', radius, ...angles, closed: close, ...arcLabel }
          : { type: 'step', kind: 'ellipsePath', radius, ...angles, closed: close, ...arcLabel },
    ],
  };
};
