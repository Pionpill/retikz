import type { IRPath, IRTarget } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';

import { DEFAULT_SHAPE_CLOSED, SHAPE_PATH_KEYS, shapeAngles, shapeBoxGeometry } from '../_shared';
import type { IREllipse } from './schema';

/** 将 Ellipse 意图下沉为单一 Core Path */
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
