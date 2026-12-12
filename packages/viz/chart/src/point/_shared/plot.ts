import type { IRPlotDomainPadding, IRPlotScaleOperation } from '@retikz/plot';
import { BuiltinPlotCoordinate, BuiltinPlotScale } from '@retikz/plot';

import type { ChartScaleDefaultsResolveContext } from '../../_chart/contract';
import { chartRecipeId } from '../../_chart/resolve';
import { RetikzChartError, RetikzChartErrorCode } from '../../error';
import type { IRPointAutoPadding, IRPointPositionDomainPadding } from './schema';

const pointContinuousPositionScaleTypes = new Set<string>([
  BuiltinPlotScale.Linear,
  BuiltinPlotScale.Time,
  BuiltinPlotScale.Log,
  BuiltinPlotScale.Pow,
  BuiltinPlotScale.Sqrt,
  BuiltinPlotScale.Symlog,
  BuiltinPlotScale.Radial,
]);

/**
 * 将点图配方显式声明的 `domainPadding` 转换为位置比例尺上的默认定义域留白
 * @param context 比例尺默认值解析上下文
 * @returns 补齐 `domainPadding` 后的比例尺操作列表
 * @throws {RetikzChartError} 当按 `left`/`right`/`top`/`bottom` 指定单边留白但坐标系并非 `cartesian-2d` 时抛出
 */
export const resolvePointScaleDefaults = (
  context: ChartScaleDefaultsResolveContext,
): ReadonlyArray<IRPlotScaleOperation> => {
  const padding = context.source.recipe.properties?.domainPadding as IRPointPositionDomainPadding | undefined;
  if (padding === undefined) return context.scales;
  const strategy = context.source.recipe.properties?.autoPadding as IRPointAutoPadding | undefined;
  const pointAware = (typeof strategy === 'object' ? strategy.kind : strategy) === 'point-aware';
  const coordinates =
    context.spatial.coordinate === undefined
      ? (context.spatial.composition?.views?.map(view => view.coordinate) ?? [])
      : [context.spatial.coordinate];
  const specificSide =
    typeof padding === 'object'
      ? ['left', 'right', 'top', 'bottom'].find(side => Object.hasOwn(padding, side))
      : undefined;
  if (
    specificSide !== undefined &&
    !coordinates.every(coordinate => coordinate.type === BuiltinPlotCoordinate.Cartesian2D)
  ) {
    throw new RetikzChartError({
      code: RetikzChartErrorCode.ResolvePlotInvalid,
      message: 'Specific Point domain padding sides require a Cartesian coordinate',
      details: { path: ['recipe', 'properties', 'domainPadding', specificSide] },
    });
  }
  const roles = new Map<string, 'x' | 'y'>([
    [chartRecipeId(context.source.recipe.chartType, 'scale.x'), 'x'],
    [chartRecipeId(context.source.recipe.chartType, 'scale.y'), 'y'],
  ]);
  for (const [role, name] of Object.entries(context.encodings.positionScales)) {
    if (role === 'x' || role === 'y') roles.set(name, role);
  }
  const extensions = new Set(
    (context.encodings.extensionScales ?? context.source.plotExtension?.scales ?? []).map(scale => scale.name),
  );
  return context.scales.map(scale => {
    const role = roles.get(scale.name);
    if (role === undefined || extensions.has(scale.name) || Object.hasOwn(scale, 'domainPadding')) return scale;
    if (!pointAware && !pointContinuousPositionScaleTypes.has(scale.type)) return scale;
    if (typeof padding === 'number') return { ...scale, domainPadding: padding };
    const start = padding[role === 'x' ? 'left' : 'top'] ?? padding[role] ?? padding.default;
    const end = padding[role === 'x' ? 'right' : 'bottom'] ?? padding[role] ?? padding.default;
    const kind = padding.kind ?? 'range';
    if (start === undefined && end === undefined && kind === 'range') return scale;
    const range = 'range' in scale ? scale.range : undefined;
    const increasing =
      Array.isArray(range) && typeof range[0] === 'number' && typeof range[1] === 'number'
        ? range[1] >= range[0]
        : role === 'x';
    const lower = increasing ? start : end;
    const upper = increasing ? end : start;
    const domainPadding: IRPlotDomainPadding = {
      kind,
      ...(lower === undefined ? (kind === 'ratio' ? { lower: 0 } : {}) : { lower }),
      ...(upper === undefined ? (kind === 'ratio' ? { upper: 0 } : {}) : { upper }),
    };
    return { ...scale, domainPadding };
  });
};
