import type { IRPath } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';

import { SHAPE_PATH_KEYS, shapeAngles } from '../_shared';
import { ArcSchema } from './schema';
import type { IRArc } from './schema';

const DEFAULT_ARC_CLOSE = ArcSchema.shape.close.parse(undefined);

/** 将 Arc 意图下沉为单一 Core Path */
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
