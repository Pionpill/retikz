import type { IRPath } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';
import { pointAtEllipseArcAngle } from '@retikz/math';

import { SHAPE_PATH_KEYS, shapeAngles } from '../_shared';
import type { IRSector } from './schema';

/**
 * 将实心扇形或环形扇区 IR 下沉为单一闭合 Core Path
 * @description 展开起止角并将 `label` 从宿主路径移至外弧步骤上。未提供内半径或内半径为零时，输出从 `center` 出发的扇形闭合 `circlePath` 或 `ellipsePath` 步骤；内半径为正时，依次沿外弧、径向连线、反向内弧与闭合连线构成环形扇区
 * @param source 扇形或环形扇区的持久化 IR 输入
 * @returns 等价的 Core `IRPath`
 */
export const lowerSector = (source: IRSector): IRPath => {
  const { startAngle, endAngle } = shapeAngles(source);
  const { label: _hostLabel, ...properties } = pickDefined(source, SHAPE_PATH_KEYS);
  void _hostLabel;

  const { label, innerRadius: inner, radius: sourceRadius, center: sourceCenter } = source;
  const arcLabel = label === undefined ? {} : { label };

  if (inner === undefined || inner === 0 || (typeof inner === 'object' && inner.x === 0))
    return {
      ...properties,
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: sourceCenter },
        typeof sourceRadius === 'number'
          ? {
              type: 'step',
              kind: 'circlePath',
              radius: sourceRadius,
              startAngle,
              endAngle,
              closed: 'sector',
              ...arcLabel,
            }
          : {
              type: 'step',
              kind: 'ellipsePath',
              radius: sourceRadius,
              startAngle,
              endAngle,
              closed: 'sector',
              ...arcLabel,
            },
      ],
    };

  // 正内半径分支已在 Schema 中限定 center 为字面笛卡尔坐标
  const center = sourceCenter as [number, number];
  const radius = sourceRadius;
  const outerStart = pointAtEllipseArcAngle({
    center,
    radiusX: typeof radius === 'number' ? radius : radius.x,
    radiusY: typeof radius === 'number' ? radius : radius.y,
    angleDeg: startAngle,
  });
  const innerEnd = pointAtEllipseArcAngle({
    center,
    radiusX: typeof inner === 'number' ? inner : inner.x,
    radiusY: typeof inner === 'number' ? inner : inner.y,
    angleDeg: endAngle,
  });

  return {
    ...properties,
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: outerStart },
      { type: 'step', kind: 'arc', center, radius, startAngle, endAngle, ...arcLabel },
      { type: 'step', kind: 'line', to: innerEnd },
      { type: 'step', kind: 'arc', center, radius: inner, startAngle: endAngle, endAngle: startAngle },
      { type: 'step', kind: 'line', to: outerStart },
    ],
  };
};
