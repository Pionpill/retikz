import type { InputPathBoundaryLabel } from '@retikz/core';
import { curve } from '@retikz/math';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';
import type { CanonicalRibbonEndpoint } from '../resolve';
import type { RibbonEndpointGeometry } from './caps';
import { commandsToSegmentInputs, segmentInputToCurve } from './centerline';

/**
 * 根据端帽在端面外向上的最远突出位置生成端点边界标签的布局请求
 * @description 将端帽所有曲线段及起点投影到端面外向方向，找到最远边界位置作为标签锚点，确保标签紧贴端帽外缘而不会与端帽重叠
 * @param endpoint 当前处理的端点类型（`'start'` 或 `'end'`）
 * @param config 已补全默认值的端点配置
 * @param geometry 该端点已解析的端帽几何信息
 * @returns 边界标签请求数组；端点未配置标签时返回空数组
 * @throws 当无法从端帽几何计算出有限的外向边界投影时抛出 `RetikzExtensionError`
 */
export const endpointLabelInput = (
  endpoint: 'start' | 'end',
  config: CanonicalRibbonEndpoint,
  geometry: RibbonEndpointGeometry,
): Array<InputPathBoundaryLabel> => {
  if (config.label === undefined) return [];

  const { center, outward, commands } = geometry;
  const projections = commandsToSegmentInputs(commands, `${endpoint}.cap`).map(
    input => curve.projectedRange(segmentInputToCurve(input), outward).max,
  );

  // 即使端帽宽度为零导致所有退化曲线段被过滤，也保留起点投影以保证结果有效
  const first = commands[0];
  if (first.kind === 'move') projections.push(first.to[0] * outward[0] + first.to[1] * outward[1]);
  const h = Math.max(...projections) - center[0] * outward[0] - center[1] * outward[1];
  if (!Number.isFinite(h))
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: `Ribbon ${endpoint}.label has no finite cap support.`,
      details: { endpoint, path: `${endpoint}.label` },
    });

  return [
    {
      label: config.label,
      point: [center[0] + h * outward[0], center[1] + h * outward[1]],
      outward,
      sourcePath: ['kindOptions', endpoint, 'label'],
    },
  ];
};
