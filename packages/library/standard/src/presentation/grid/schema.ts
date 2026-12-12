import { CompositeBaseSchema, PolarPositionSchema, PositionSchema, ScopePropsSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { NonNegativeNumberSchema, PositiveIntegerSchema, PositiveNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { boolean, enum as zodEnum, literal, number, strictObject, union } from 'zod';
import type { infer as ZodInfer, RefinementCtx, input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { getLatticeRangeError } from '../_shared/lattice';
import { StandardPathBorderStyleSchema, StandardPathStrokeStyleSchema } from '../_shared/path-style';
import { computeGridBounds } from './bounds';

/** 网格外框相对网格线的同级绘制顺序 */
export const GridBorderOrder = {
  /** 先绘制外框，使网格线显示在外框上方 */
  Behind: 'behind',
  /** 后绘制外框，使外框显示在网格线上方 */
  Front: 'front',
} as const;

/** 网格线未显式指定间距时采用的默认相邻线距 */
export const DEFAULT_GRID_LINE_SPACING = 10;

/** 网格外框同级绘制顺序的联合类型 */
export type GridBorderOrder = ValueOf<typeof GridBorderOrder>;

const GridCartesianBoundsSchema = strictObject({
  start: PositionSchema.describe('First inclusive Cartesian corner of the grid bounds.'),
  end: PositionSchema.describe('Second inclusive Cartesian corner of the grid bounds.'),
});

const GridCenteredBoundsSchema = strictObject({
  position: union([PositionSchema, PolarPositionSchema]).describe(
    'Geometric grid center; PolarPosition is resolved by Core during Scene compilation.',
  ),
  width: NonNegativeNumberSchema.describe('Non-negative grid width in user units.'),
  height: NonNegativeNumberSchema.describe('Non-negative grid height in user units.'),
});

const GridBoundsSchema = union([GridCartesianBoundsSchema, GridCenteredBoundsSchema]).describe(
  'Either two unordered Cartesian corners or a center position with width and height.',
);

const GridLineMajorSchema = strictObject({
  every: PositiveIntegerSchema.describe('Positive origin-relative lattice interval for major lines.'),
  offset: number().int().default(0).describe('Origin-relative lattice index offset for major lines.'),
  style: StandardPathStrokeStyleSchema.optional().describe('Style fields overriding ordinary grid-line style.'),
});

/**
 * 校验单个方向网格线的间距、对齐基准、边界线策略、描边样式与主网格线覆盖规则
 * @description `spacing` 默认使用 `DEFAULT_GRID_LINE_SPACING`，`includeBoundary` 默认为 `false`；
 * 省略 `origin` 时会在规范化阶段自动对齐到对应方向的网格下界
 */
export const GridLineInputSchema = strictObject({
  spacing: PositiveNumberSchema.default(DEFAULT_GRID_LINE_SPACING).describe(
    'Positive distance between adjacent grid lines in this direction.',
  ),
  origin: number().optional().describe('Optional origin-relative lattice coordinate for this direction.'),
  includeBoundary: boolean().default(false).describe('Whether missing bounds edges are added as grid lines.'),
  style: StandardPathStrokeStyleSchema.optional().describe('Style for ordinary grid lines.'),
  major: GridLineMajorSchema.optional().describe('Optional major-line interval and style override.'),
}).describe('Configuration shared by one grid-line direction.');

const GridLinePairSchema = strictObject({
  vertical: GridLineInputSchema.describe('Configuration for vertical grid lines.'),
  horizontal: GridLineInputSchema.describe('Configuration for horizontal grid lines.'),
});

/**
 * 校验网格线的整体配置形式，支持布尔开关、双方向共用配置或分别配置竖直与水平方向
 * @description 省略或传入 `true` 时使用默认间距启用两个方向的网格线，传入 `false` 时隐藏全部网格线
 */
export const GridLineSchema = union([boolean(), GridLineInputSchema, GridLinePairSchema])
  .default(true)
  .describe('Disabled, shared, or direction-specific grid-line configuration.');

const GridBorderSchema = strictObject({
  padding: NonNegativeNumberSchema.default(0).describe('Uniform outward border padding in user units.'),
  order: zodEnum(GridBorderOrder)
    .default(GridBorderOrder.Front)
    .describe('Whether the border is emitted behind or in front of grid lines.'),
  extendLines: boolean().default(false).describe('Whether grid lines extend to the padded border bounds.'),
  style: StandardPathBorderStyleSchema.optional().describe('Style for the optional border path.'),
});

const GridBaseSchema = CompositeBaseSchema.extend({
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('grid').describe('Composite type for a regular Cartesian grid.'),
  ...ScopePropsSchema.shape,
  bounds: GridBoundsSchema.describe('Unordered Cartesian corners or a center position with non-negative dimensions.'),
  line: GridLineSchema,
  border: GridBorderSchema.optional().describe('Optional padded border and its drawing order.'),
});

type InputGridRefinement = ZodInfer<typeof GridBaseSchema>;

type GridLineConfig = ZodInfer<typeof GridLineInputSchema>;

type GridLinePair = { vertical: GridLineConfig; horizontal: GridLineConfig };

/** 提取显式对象形式的竖直与水平网格线配置；布尔简写返回 `false` */
const getExplicitGridLines = (line: InputGridRefinement['line']): GridLinePair | false => {
  if (line === false || line === true) return false;
  if ('vertical' in line) return line;
  return { vertical: line, horizontal: line };
};

/** 根据输入形态定位单方向网格间距字段在校验报错中的属性路径 */
const getGridLineSpacingPath = (
  line: InputGridRefinement['line'],
  direction: 'vertical' | 'horizontal',
): Array<string> => {
  if (line === true) return ['line'];
  if (typeof line === 'object' && 'vertical' in line) return ['line', direction, 'spacing'];
  return ['line', 'spacing'];
};

/** 对已指定 `origin` 的显式网格线配置校验格点序号与单轴数量上限 */
const refineGrid = (grid: InputGridRefinement, ctx: RefinementCtx): void => {
  const line = getExplicitGridLines(grid.line);
  if (line === false) return;

  const bounds = computeGridBounds(grid.bounds);
  const verticalError =
    line.vertical.origin === undefined
      ? undefined
      : getLatticeRangeError({
          min: bounds.minX,
          max: bounds.maxX,
          spacing: line.vertical.spacing,
          origin: line.vertical.origin,
          includeBoundary: line.vertical.includeBoundary,
        });
  const horizontalError =
    line.horizontal.origin === undefined
      ? undefined
      : getLatticeRangeError({
          min: bounds.minY,
          max: bounds.maxY,
          spacing: line.horizontal.spacing,
          origin: line.horizontal.origin,
          includeBoundary: line.horizontal.includeBoundary,
        });

  if (verticalError !== undefined) {
    ctx.addIssue({
      code: 'custom',
      path: getGridLineSpacingPath(grid.line, 'vertical'),
      message: verticalError,
    });
  }

  if (horizontalError !== undefined) {
    ctx.addIssue({
      code: 'custom',
      path: getGridLineSpacingPath(grid.line, 'horizontal'),
      message: horizontalError,
    });
  }
};

/**
 * 校验规则笛卡尔网格复合图元的边界、线条与外框配置
 * @description 支持双角点或中心点加宽高两种边界写法；当网格线显式指定对齐基准 `origin` 时，在校验阶段即检查单轴格点数是否超限
 */
export const GridSchema = GridBaseSchema.superRefine(refineGrid);

/** 单方向网格线配置的持久化输入类型 */
export type IRGridLine = ZodInput<typeof GridLineInputSchema>;

/** 规则笛卡尔网格的持久化复合图元输入类型 */
export type IRGrid = Omit<ZodInput<typeof GridSchema>, keyof IRScopeProps | 'bounds'> &
  IRScopeProps &
  Pick<ZodInfer<typeof GridSchema>, 'bounds'>;
