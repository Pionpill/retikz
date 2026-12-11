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

/** Grid 边框的 sibling 绘制顺序 */
export const GridBorderOrder = {
  Behind: 'behind',
  Front: 'front',
} as const;

/** Grid 线条未显式指定间距时使用的默认格距 */
export const DEFAULT_GRID_LINE_SPACING = 10;

/** Grid 边框 sibling 绘制顺序取值 */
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

/** 校验单个方向的网格线间距、格点原点与边界线策略 */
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

/** 校验关闭网格线、共用配置或分别配置两个方向的输入 */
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

const getExplicitGridLines = (line: InputGridRefinement['line']): GridLinePair | false => {
  if (line === false || line === true) return false;
  if ('vertical' in line) return line;
  return { vertical: line, horizontal: line };
};

const getGridLineSpacingPath = (
  line: InputGridRefinement['line'],
  direction: 'vertical' | 'horizontal',
): Array<string> => {
  if (line === true) return ['line'];
  if (typeof line === 'object' && 'vertical' in line) return ['line', direction, 'spacing'];
  return ['line', 'spacing'];
};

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

/** 校验网格范围、线条与边框配置，并检查格点范围是否合法 */
export const GridSchema = GridBaseSchema.superRefine(refineGrid);

/** 持久化的单个 Grid 方向线条配置 */
export type IRGridLine = ZodInput<typeof GridLineInputSchema>;

/** 持久化的 Standard Grid composite */
export type IRGrid = Omit<ZodInput<typeof GridSchema>, keyof IRScopeProps | 'bounds'> &
  IRScopeProps &
  Pick<ZodInfer<typeof GridSchema>, 'bounds'>;
