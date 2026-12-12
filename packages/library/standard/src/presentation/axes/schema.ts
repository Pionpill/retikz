import {
  ArrowDetailSchema,
  CompositeBaseSchema,
  LabelVisualStyleSchema,
  PositionSchema,
  ScopePropsSchema,
  TextBlockSchema,
} from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { NonNegativeNumberSchema, PositiveNumberSchema } from '@retikz/foundation';
import { array, discriminatedUnion, enum as zodEnum, literal, number, strictObject, union } from 'zod';
import type { infer as ZodInfer, RefinementCtx, input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { getLatticeRangeError } from '../_shared/lattice';
import { StandardPathStrokeStyleSchema } from '../_shared/path-style';
import { AxesArrowMode, AxesLabelEnd, AxesTickExtent, AxesTickSide, AxesTickSourceKind } from './constants';
import { axesTickRangeOf, enumerateAxesTickValues, resolveAxesExtent } from './ticks';

const AxesDirectionalExtentSchema = strictObject({
  negative: NonNegativeNumberSchema.describe('Drawing length in the negative axis direction.'),
  positive: NonNegativeNumberSchema.describe('Drawing length in the positive axis direction.'),
});

const AxesExtentSchema = union([
  PositiveNumberSchema.describe('Symmetric drawing length in both axis directions.'),
  AxesDirectionalExtentSchema,
]).describe('Symmetric or direction-specific axis drawing lengths.');

const AxesGridSchema = strictObject({
  spacing: PositiveNumberSchema.describe('Positive grid spacing along the owning axis.'),
  offset: number().default(0).describe('Axis-local mathematical offset used as the grid lattice alignment origin.'),
  style: StandardPathStrokeStyleSchema.optional().describe('Stroke style for grid lines projected from this axis.'),
});

const AxesLineSchema = strictObject({
  arrows: zodEnum(AxesArrowMode)
    .default(AxesArrowMode.Positive)
    .describe('Arrow placement at the negative and positive endpoints of this axis.'),
  arrowDetail: ArrowDetailSchema.optional().describe(
    'Core arrow visual details shared by both endpoints, with start and end overrides for negative and positive ends.',
  ),
  style: StandardPathStrokeStyleSchema.optional().describe('Stroke style for this axis line.'),
});

const AxesAxisLabelObjectSchema = strictObject({
  text: TextBlockSchema.describe('Static axis-label text block.'),
  end: zodEnum(AxesLabelEnd).default(AxesLabelEnd.Positive).describe('Axis endpoint beyond which the label is placed.'),
  offset: NonNegativeNumberSchema.default(8).describe('Label-center offset beyond the selected endpoint.'),
  style: LabelVisualStyleSchema.optional().describe('Core text style fields for this axis label.'),
});

const AxesAxisLabelSchema = union([literal(false), TextBlockSchema, AxesAxisLabelObjectSchema]);

const AxesTickSpacingSourceSchema = strictObject({
  kind: literal(AxesTickSourceKind.Spacing).describe('Discriminator for regularly spaced ticks.'),
  spacing: PositiveNumberSchema.describe('Positive distance between adjacent ticks in axis-local user units.'),
  extent: zodEnum(AxesTickExtent)
    .default(AxesTickExtent.Both)
    .describe('Negative, positive, or both half-axes on which ticks are emitted.'),
});

const AxesTickValuesSourceSchema = strictObject({
  kind: literal(AxesTickSourceKind.Values).describe('Discriminator for explicit signed tick values.'),
  values: array(number())
    .min(1)
    .max(10_000)
    .describe('Strictly increasing nonzero axis-local values inside the axis extent.'),
});

const AxesTickSourceSchema = discriminatedUnion('kind', [AxesTickSpacingSourceSchema, AxesTickValuesSourceSchema]);

const AxesTickLabelEntrySchema = strictObject({
  value: number().describe('Existing tick value to annotate.'),
  text: TextBlockSchema.describe('Static text block shown for this tick.'),
});

const AxesTickLabelsSchema = strictObject({
  entries: array(AxesTickLabelEntrySchema)
    .min(1)
    .describe('Static labels attached to a subset of emitted tick values.'),
  offset: NonNegativeNumberSchema.default(4).describe('Gap from the tick endpoint to the label center.'),
  style: LabelVisualStyleSchema.optional().describe('Core text style fields shared by these tick labels.'),
});

const AxesTicksSchema = strictObject({
  source: AxesTickSourceSchema.describe('Regular or explicit tick source.'),
  side: zodEnum(AxesTickSide)
    .default(AxesTickSide.Both)
    .describe('Perpendicular positive, negative, or both sides of the axis on which tick segments extend.'),
  endpointGap: NonNegativeNumberSchema.default(6).describe(
    'Minimum distance from either axis endpoint at which a tick may be emitted.',
  ),
  length: PositiveNumberSchema.default(6).describe('Total tick-segment length distributed across the selected side.'),
  style: StandardPathStrokeStyleSchema.optional().describe('Stroke style for ticks on this axis.'),
  labels: union([literal(false), AxesTickLabelsSchema])
    .optional()
    .describe('Optional static labels for selected emitted ticks.'),
});

const AxesAxisSchema = strictObject({
  extent: AxesExtentSchema.describe('Drawing lengths in the negative and positive directions of this axis.'),
  line: union([literal(false), AxesLineSchema])
    .optional()
    .describe('Axis baseline and endpoint arrows, or false to hide only the baseline.'),
  ticks: union([literal(false), AxesTicksSchema])
    .optional()
    .describe('Ticks and optional static tick labels for this axis.'),
  grid: union([literal(false), AxesGridSchema])
    .optional()
    .describe('Optional lightweight grid lines projected perpendicular to this axis.'),
  label: AxesAxisLabelSchema.optional().describe('Axis name, styled label, or false to hide it.'),
});

const AxesOriginLabelObjectSchema = strictObject({
  text: TextBlockSchema.describe('Static origin-label text block.'),
  offset: NonNegativeNumberSchema.default(10).describe('Diagonal label-center offset from the origin.'),
  style: LabelVisualStyleSchema.optional().describe('Core text style fields for the origin label.'),
});

const AxesOriginLabelSchema = union([literal(false), TextBlockSchema, AxesOriginLabelObjectSchema]);

const AxesOriginSchema = strictObject({
  position: PositionSchema.default([0, 0]).describe('Screen-space origin shared by axes, grids, ticks, and labels.'),
  label: AxesOriginLabelSchema.default(false).describe('Optional single static label at the shared origin.'),
});

const AxesBaseSchema = CompositeBaseSchema.extend({
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('axes').describe('Composite type for static Cartesian reference axes.'),
  ...ScopePropsSchema.shape,
  origin: AxesOriginSchema.default(() => AxesOriginSchema.parse({})).describe(
    'Shared screen-space origin and optional static origin label for both axes.',
  ),
  x: AxesAxisSchema.describe('Horizontal axis configuration and its perpendicular grid projection.'),
  y: AxesAxisSchema.describe('Vertical axis configuration and its perpendicular grid projection.'),
});

type InputAxesRefinement = ZodInfer<typeof AxesBaseSchema>;

type InputAxesAxis = InputAxesRefinement['x'];

/** 按相对浮点容差比较两个刻度值是否相等 */
const valuesEqual = (left: number, right: number): boolean =>
  Math.abs(left - right) <= Number.EPSILON * Math.max(1, Math.abs(left), Math.abs(right)) * 8;

/** 校验单轴刻度来源的合法性以及刻度标签与实际生成刻度的唯一对应关系 */
const refineAxisTicks = (axis: InputAxesAxis, axisKey: 'x' | 'y', ctx: RefinementCtx): void => {
  if (axis.ticks === undefined || axis.ticks === false) return;

  const extent = resolveAxesExtent(axis.extent);
  const ticks = axis.ticks;
  const source = ticks.source;
  if (source.kind === AxesTickSourceKind.Spacing) {
    const range = axesTickRangeOf(extent, source.extent);
    const error = getLatticeRangeError({ ...range, spacing: source.spacing, origin: 0, includeBoundary: false });
    if (error !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: [axisKey, 'ticks', 'source', 'spacing'],
        message: error,
      });
      return;
    }
  } else {
    source.values.forEach((value, index) => {
      if (value === 0) {
        ctx.addIssue({
          code: 'custom',
          path: [axisKey, 'ticks', 'source', 'values', index],
          message: 'Explicit tick values must exclude the origin.',
        });
        return;
      }

      if (value < -extent.negative || value > extent.positive) {
        ctx.addIssue({
          code: 'custom',
          path: [axisKey, 'ticks', 'source', 'values', index],
          message: 'Explicit tick values must be inside the axis extent.',
        });
        return;
      }

      if (index > 0 && value <= source.values[index - 1]) {
        ctx.addIssue({
          code: 'custom',
          path: [axisKey, 'ticks', 'source', 'values', index],
          message: 'Explicit tick values must be strictly increasing.',
        });
      }
    });
  }

  if (ticks.labels === undefined || ticks.labels === false) return;

  const tickValues = enumerateAxesTickValues(source, extent, ticks.endpointGap);
  const labels = ticks.labels;
  labels.entries.forEach((entry, index) => {
    if (!tickValues.some(value => valuesEqual(value, entry.value))) {
      ctx.addIssue({
        code: 'custom',
        path: [axisKey, 'ticks', 'labels', 'entries', index, 'value'],
        message: 'Tick label values must refer to an emitted tick.',
      });
    }

    for (let previous = 0; previous < index; previous++) {
      if (!valuesEqual(labels.entries[previous].value, entry.value)) continue;
      ctx.addIssue({
        code: 'custom',
        path: [axisKey, 'ticks', 'labels', 'entries', index, 'value'],
        message: 'Tick label values must be unique.',
      });
      break;
    }
  });
};

/** 判断单条坐标轴是否至少启用了一项可见元素（基线、刻度、网格或轴名称） */
const axisHasOutput = (axis: InputAxesAxis): boolean =>
  axis.line !== false ||
  (axis.ticks !== undefined && axis.ticks !== false) ||
  (axis.grid !== undefined && axis.grid !== false) ||
  axis.label !== false;

/** 校验单条坐标轴的正向长度、辅助网格格点上限及刻度配置 */
const refineAxis = (axis: InputAxesAxis, axisKey: 'x' | 'y', ctx: RefinementCtx): void => {
  const extent = resolveAxesExtent(axis.extent);
  if (extent.negative === 0 && extent.positive === 0) {
    ctx.addIssue({
      code: 'custom',
      path: [axisKey, 'extent'],
      message: `${axisKey}.extent requires a positive direction length.`,
    });
  }

  if (axis.grid !== undefined && axis.grid !== false) {
    const error = getLatticeRangeError({
      min: -extent.negative,
      max: extent.positive,
      spacing: axis.grid.spacing,
      origin: axis.grid.offset,
      includeBoundary: false,
    });
    if (error !== undefined) {
      ctx.addIssue({ code: 'custom', path: [axisKey, 'grid', 'spacing'], message: error });
    }
  }

  refineAxisTicks(axis, axisKey, ctx);
};

/** 校验坐标轴整体至少产生一个可见元素，并分别执行横纵双轴的跨字段检查 */
const refineAxes = (axes: InputAxesRefinement, ctx: RefinementCtx): void => {
  if (!axisHasOutput(axes.x) && !axisHasOutput(axes.y) && axes.origin.label === false) {
    ctx.addIssue({ code: 'custom', path: ['x'], message: 'Axes requires at least one visible axis artifact.' });
  }

  refineAxis(axes.x, 'x', ctx);
  refineAxis(axes.y, 'y', ctx);
};

/**
 * 校验静态笛卡尔参考坐标轴的完整输入结构与跨字段约束
 * @description 除基础字段校验外，还会确保至少存在一个可见元素、各轴至少有一个方向长度大于零、
 * 网格与规则刻度不超过单轴安全格点数上限，且显式刻度值及刻度标签条目均合法无重复
 */
export const AxesSchema = AxesBaseSchema.superRefine(refineAxes);

/** 静态笛卡尔参考坐标轴的持久化复合图元输入类型 */
export type IRAxes = Omit<ZodInput<typeof AxesSchema>, keyof IRScopeProps> & IRScopeProps;
