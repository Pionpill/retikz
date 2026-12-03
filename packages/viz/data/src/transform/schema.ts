import {
  createOpenStringSchema,
  JsonValueSchema,
  NonBlankStringSchema,
  NonNegativeNumberSchema,
  PositiveIntegerSchema,
  PositiveNumberSchema,
} from '@retikz/foundation';
import {
  array,
  boolean,
  discriminatedUnion,
  literal,
  number,
  object,
  record,
  strictObject,
  string,
  tuple,
  union,
  enum as zodEnum,
} from 'zod';

import { ReducerMetricsSchema, reducerOutputFieldsOf } from '../operators/reducer';
import { RegressionMethodSchema } from '../operators/regression';
import { BUILTIN_SELECTOR_OPERATION_SCHEMAS, RowSelectorTie, SelectorOperationSchema } from '../operators/selector';
import { DataSortOrder } from '../order';
import {
  BuiltinDataTransform,
  DensityBandwidthKind,
  JitterAxis,
  NormalizeBasis,
  PairMeasureOperationKind,
  RESERVED_TRANSFORM_KINDS,
  StackOffset,
} from './constants';
import { createTransformSchema } from './factory';

/** 校验分组字段列表，按字段顺序逐层分组，每层保留首次出现顺序；省略或空列表表示所有行属于同一组 */
const GroupBySchema = array(NonBlankStringSchema)
  .optional()
  .describe(
    'Fields defining independent groups, in hierarchy order. Groups retain first-seen order at each level; absent or empty runs once over all rows.',
  );

/** 校验各组内按单字段及指定方向稳定排序的数据变换 */
export const SortParamsSchema = strictObject({
  groupBy: GroupBySchema,
  field: NonBlankStringSchema.describe('Sort field'),
  order: zodEnum(DataSortOrder).optional().describe('Sort direction; default ascending'),
}).describe(
  'Stably sort rows within each group by one field; groups follow field hierarchy and first-seen order at each level',
);

/** SortTransformSchema 的完整变换操作契约 */
export const SortTransformSchema = createTransformSchema(BuiltinDataTransform.Sort, SortParamsSchema).describe(
  'SortTransform operation',
);

/** 校验将分组数据归约为指标行的操作，指标输出字段不得覆盖分组字段 */
export const SummarizeParamsSchema = strictObject({
  groupBy: GroupBySchema,
  metrics: ReducerMetricsSchema.describe('Reducer metrics'),
})
  .superRefine((operation, ctx) => {
    const groupFields = new Set(operation.groupBy ?? []);
    operation.metrics.forEach((metric, metricIndex) => {
      for (const { field, path } of reducerOutputFieldsOf(metric)) {
        if (!groupFields.has(field)) continue;

        ctx.addIssue({
          code: 'custom',
          path: ['metrics', metricIndex, ...path],
          message: `reducer output field "${field}" must not collide with a groupBy field`,
        });
      }
    });
  })
  .describe('Group rows into metric rows');

/** SummarizeTransformSchema 的完整变换操作契约 */
export const SummarizeTransformSchema = createTransformSchema(
  BuiltinDataTransform.Summarize,
  SummarizeParamsSchema,
).describe('SummarizeTransform operation');

/** 校验按组选择代表行并可选输出一基排名的操作 */
export const SelectParamsSchema = strictObject({
  groupBy: GroupBySchema,
  selector: SelectorOperationSchema.describe('Built-in or registered rule selecting rows within each group'),
  rankAs: NonBlankStringSchema.optional().describe('Write the one-based rank on selected rows only'),
}).describe('Emit only the selected rows. Set groupBy to the fields defining each independent selection group.');

/** SelectTransformSchema 的完整变换操作契约 */
export const SelectTransformSchema = createTransformSchema(BuiltinDataTransform.Select, SelectParamsSchema).describe(
  'Keep only representative rows. groupBy defines independent selections; without it the selector runs once across the entire dataset.',
);

const AnnotateSelectorTieSchema = union([literal(RowSelectorTie.First), literal(RowSelectorTie.Last)])
  .optional()
  .describe('Single-row tie-breaking strategy; default first');

const AnnotateSelectorOperationSchema = discriminatedUnion('kind', [
  BUILTIN_SELECTOR_OPERATION_SCHEMAS.Min.extend({ tie: AnnotateSelectorTieSchema }),
  BUILTIN_SELECTOR_OPERATION_SCHEMAS.Max.extend({ tie: AnnotateSelectorTieSchema }),
  BUILTIN_SELECTOR_OPERATION_SCHEMAS.First,
  BUILTIN_SELECTOR_OPERATION_SCHEMAS.Last,
  BUILTIN_SELECTOR_OPERATION_SCHEMAS.Top.extend({
    n: literal(1).describe('Selected row count; fixed to one for annotation'),
    tie: AnnotateSelectorTieSchema,
  }),
  BUILTIN_SELECTOR_OPERATION_SCHEMAS.Bottom.extend({
    n: literal(1).describe('Selected row count; fixed to one for annotation'),
    tie: AnnotateSelectorTieSchema,
  }),
  BUILTIN_SELECTOR_OPERATION_SCHEMAS.Nth,
]).describe('Built-in selector operation guaranteed to select at most one row');

/** 校验单行选择器及写入注解结果的字段 */
export const AnnotateSelectorSchema = strictObject({
  selector: AnnotateSelectorOperationSchema.describe('Single-row selector'),
  as: NonBlankStringSchema.describe(
    'Column added to every row in the group: the selected row’s by-field value, or its one-based rank for first, last and nth',
  ),
}).describe('Single-row selector annotation');

/** 校验为行追加分组指标或选择器注解的操作，拒绝重复输出字段 */
export const AnnotateParamsSchema = strictObject({
  groupBy: GroupBySchema,
  metrics: ReducerMetricsSchema.optional().describe('Reducer metrics'),
  selectors: array(AnnotateSelectorSchema).min(1).optional().describe('Single-row selector annotations'),
})
  .superRefine((operation, ctx) => {
    if (operation.metrics === undefined && operation.selectors === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'annotate transform requires metrics or selectors',
      });
    }

    const outputFields = new Set(
      (operation.metrics ?? []).flatMap(metric => reducerOutputFieldsOf(metric).map(output => output.field)),
    );
    operation.selectors?.forEach((selector, selectorIndex) => {
      if (outputFields.has(selector.as)) {
        ctx.addIssue({
          code: 'custom',
          path: ['selectors', selectorIndex, 'as'],
          message: `duplicate annotate output field "${selector.as}"`,
        });
      }

      outputFields.add(selector.as);
    });
  })
  .describe(
    'Preserve input rows. Each group receives its own metrics or the value or rank of its selected representative.',
  );

/** AnnotateTransformSchema 的完整变换操作契约 */
export const AnnotateTransformSchema = createTransformSchema(
  BuiltinDataTransform.Annotate,
  AnnotateParamsSchema,
).describe(
  'Keep every input row and broadcast group metrics or a single representative’s value or rank to every row of that group.',
);

/** 按分组累计数值并生成每行起止字段的变换配置 */
export const StackParamsSchema = object({
  x: NonBlankStringSchema.optional().describe(
    'Grouping key field: rows sharing this value stack together (the categorical axis field); omit to accumulate all rows into a single cumulative chain (e.g. pie wedges)',
  ),
  y: NonBlankStringSchema.describe('Numeric value field that is accumulated within each x group'),
  groupBy: NonBlankStringSchema.optional().describe(
    'Series field ordering segments within each stack (one segment per distinct value); omit to accumulate in data row order',
  ),
  startField: NonBlankStringSchema.optional().describe(
    'Output field for the lower bound of each segment; default "y0"',
  ),
  endField: NonBlankStringSchema.optional().describe('Output field for the upper bound of each segment; default "y1"'),
  offset: zodEnum(StackOffset)
    .optional()
    .describe(
      'Stack baseline offset: zero accumulates from 0; normalize scales non-negative values to 0..1 and rejects finite negative values; diverging separates positive/negative values; center centers the full stack; overlap draws every segment from 0',
    ),
}).describe('Stack transform: within each x group, accumulate y across series and derive [start, end] bounds per row');

/** StackTransformSchema 的完整变换操作契约 */
export const StackTransformSchema = createTransformSchema(BuiltinDataTransform.Stack, StackParamsSchema).describe(
  'StackTransform operation',
);

/** 按组独立分桶并保留组键、桶中点、边界与统计结果的变换配置 */
export const BinParamsSchema = strictObject({
  groupBy: GroupBySchema,
  field: NonBlankStringSchema.describe(
    'Continuous source field to bin; its value range is the binning domain unless extent is set',
  ),
  count: PositiveIntegerSchema.optional().describe(
    'Target number of bins; mutually exclusive with step / thresholds; default 10 when no strategy is set',
  ),
  step: PositiveNumberSchema.optional().describe(
    'Fixed bin width in data units; bins tile the domain from the lower bound; mutually exclusive with count / thresholds',
  ),
  thresholds: array(number())
    .min(1)
    .optional()
    .describe(
      'Explicit interior boundaries (sorted ascending); K thresholds yield K+1 edges (extent endpoints fill the ends) and K+1 bins; mutually exclusive with count / step',
    ),
  extent: tuple([number(), number()])
    .optional()
    .describe(
      'Override binning domain [min, max] for every group; default = observed min/max of field within each group',
    ),
  nice: boolean()
    .optional()
    .describe('Round bin boundaries to human-friendly values (count strategy only); default true'),
  startField: NonBlankStringSchema.optional().describe('Output field for each bin lower edge; default "binStart"'),
  endField: NonBlankStringSchema.optional().describe('Output field for each bin upper edge; default "binEnd"'),
  metrics: ReducerMetricsSchema.optional().describe(
    'Per-bin reducer metrics using shared reducer operations; default count as "binCount"',
  ),
})
  .superRefine((params, ctx) => {
    const groupFields = new Set(params.groupBy ?? []);
    for (const [path, field] of [
      ['field', params.field],
      ['startField', params.startField ?? 'binStart'],
      ['endField', params.endField ?? 'binEnd'],
    ]) {
      if (groupFields.has(field))
        ctx.addIssue({
          code: 'custom',
          path: [path],
          message: `bin output field "${field}" must not collide with a groupBy field`,
        });
    }
    const metrics = params.metrics ?? [{ kind: 'count' as const, as: 'binCount' }];
    metrics.forEach((metric, metricIndex) => {
      for (const { field, path } of reducerOutputFieldsOf(metric)) {
        if (groupFields.has(field))
          ctx.addIssue({
            code: 'custom',
            path: ['metrics', metricIndex, ...path],
            message: `reducer output field "${field}" must not collide with a groupBy field`,
          });
      }
    });
  })
  .describe(
    'Bin a continuous field independently within each group, emitting group keys, midpoint, edges and reducer metrics for every bin',
  );

/** BinTransformSchema 的完整变换操作契约 */
export const BinTransformSchema = createTransformSchema(BuiltinDataTransform.Bin, BinParamsSchema).describe(
  'BinTransform operation',
);

/** 从选中端点行映射字段的配置 */
export const EndpointProjectionSchema = strictObject({
  selector: SelectorOperationSchema.describe('Selector choosing the endpoint source row'),
  fields: record(NonBlankStringSchema, NonBlankStringSchema)
    .refine(fields => Object.keys(fields).length > 0, { message: 'endpoint fields must not be empty' })
    .describe(
      'Map a field suffix to an input column. The endpoint prefix is added and the first suffix letter is capitalized: x gives sourceX or targetX.',
    ),
}).describe('Relation endpoint projection: selects one row per group and maps source fields to endpoint output fields');

/** 从选中的两端行派生差值与文本字段的子算子配置 */
export const PairMeasureOperationSchema = union([
  strictObject({
    op: literal(PairMeasureOperationKind.Difference).describe(
      'Pair measure discriminator: compute target minus source for one numeric field',
    ),
    field: NonBlankStringSchema.describe('Numeric field read from the selected source and target rows'),
    as: NonBlankStringSchema.describe('Output field for the numeric difference'),
    labelAs: NonBlankStringSchema.optional().describe(
      'Optional output field for stringified label text derived from the difference',
    ),
    labelPrefix: string().optional().describe('Optional prefix for non-negative label text, commonly "+"'),
  }).describe('Difference pair measure operation'),
]).describe('Pair measure operation computed from selected source and target rows');

/** 按组选择 source / target 并生成配对结果行的变换配置 */
export const RelateParamsSchema = strictObject({
  groupBy: GroupBySchema,
  source: EndpointProjectionSchema.describe('Source endpoint selector and field projection'),
  target: EndpointProjectionSchema.describe('Target endpoint selector and field projection'),
  measures: array(PairMeasureOperationSchema)
    .min(1)
    .optional()
    .describe('Optional pair measures derived from selected source and target rows'),
}).describe(
  'Relate transform: select source and target rows per group and emit relation rows with projected endpoint fields',
);

/** RelateTransformSchema 的完整变换操作契约 */
export const RelateTransformSchema = createTransformSchema(BuiltinDataTransform.Relate, RelateParamsSchema).describe(
  'RelateTransform operation',
);

/** 将非负数值转换为组内占比的变换配置 */
export const NormalizeParamsSchema = object({
  field: NonBlankStringSchema.describe(
    'Non-negative numeric field whose within-group share is computed; finite negative values are rejected and non-finite values count as zero',
  ),
  groupBy: array(NonBlankStringSchema)
    .min(1)
    .optional()
    .describe(
      'Grouping key fields: rows sharing all these values form one normalization group (composite key); omit to normalize all rows against the global sum',
    ),
  basis: zodEnum(NormalizeBasis)
    .optional()
    .describe("Output scale: 'fraction' -> share in [0,1], 'percent' -> share in [0,100]; default 'fraction'"),
  as: NonBlankStringSchema.optional().describe(
    'Output field for the normalized share; omit to overwrite the input field in place',
  ),
}).describe(
  'Normalize transform: divide each row value by its group sum, yielding a within-group share; row-preserving. Compose before a stack transform for percentage stacking',
);

/** NormalizeTransformSchema 的完整变换操作契约 */
export const NormalizeTransformSchema = createTransformSchema(
  BuiltinDataTransform.Normalize,
  NormalizeParamsSchema,
).describe('NormalizeTransform operation');

/** 从单值与基线或双端点字段逐行派生区间的变换配置 */
export const DeriveIntervalParamsSchema = object({
  from: NonBlankStringSchema.optional().describe(
    'Value field driving a baseline-to-value interval (start = baseline, end = field value); omit only when using explicit startFrom / endFrom',
  ),
  baseline: number()
    .optional()
    .describe('Baseline the from-value interval starts at; default 0. Finite-only to keep the IR JSON round-trippable'),
  startFrom: NonBlankStringSchema.optional().describe(
    'Explicit two-field mode: field giving the interval start (pairs with endFrom; takes precedence over from / baseline)',
  ),
  endFrom: NonBlankStringSchema.optional().describe(
    'Explicit two-field mode: field giving the interval end (pairs with startFrom)',
  ),
  startField: NonBlankStringSchema.optional().describe(
    'Output column receiving the start value; startFrom names its source. Omit for "y0".',
  ),
  endField: NonBlankStringSchema.optional().describe(
    'Output column receiving the end value; endFrom names its source. Omit for "y1".',
  ),
}).describe(
  'Derive-interval transform: per-row [start, end] from one value field (baseline-to-value) or two explicit fields; row-preserving. Distinct from stack (which accumulates across rows into a cumulative chain)',
);

/** DeriveIntervalTransformSchema 的完整变换操作契约 */
export const DeriveIntervalTransformSchema = createTransformSchema(
  BuiltinDataTransform.DeriveInterval,
  DeriveIntervalParamsSchema,
).describe(
  'Create an interval on each row. Read endpoints from from/baseline or startFrom/endFrom; write them to startField/endField (otherwise y0/y1).',
);

/** 在数据单位中对数值字段施加确定性扰动的变换配置 */
export const JitterParamsSchema = object({
  axis: zodEnum(JitterAxis)
    .optional()
    .describe(
      "Which positional field(s) to perturb; default 'x'. The jittered field MUST be a continuous numeric field (v1 jitter is a pre-scale offset in data units)",
    ),
  xField: NonBlankStringSchema.optional().describe(
    'Continuous numeric field jittered on the x axis; default "x". Read when axis is "x" or "both"',
  ),
  yField: NonBlankStringSchema.optional().describe(
    'Continuous numeric field jittered on the y axis; default "y". Read when axis is "y" or "both"',
  ),
  amount: NonNegativeNumberSchema.optional().describe(
    'Maximum absolute offset in DATA units added to each value pre-scale; offsets are drawn uniformly from [-amount, +amount]. Default 1. Data-space only',
  ),
  seed: number()
    .int()
    .optional()
    .describe(
      'Integer seed for the deterministic PRNG (mulberry32); the SAME seed reproduces identical offsets across SSR and hydration. Default 0',
    ),
}).describe(
  'Jitter transform: add a deterministic pseudo-random offset in data units to a continuous numeric positional field; row-preserving and JSON-serializable',
);

/** JitterTransformSchema 的完整变换操作契约 */
export const JitterTransformSchema = createTransformSchema(BuiltinDataTransform.Jitter, JitterParamsSchema).describe(
  'JitterTransform operation',
);

/** Gaussian KDE 的自动或显式带宽配置 */
export const DensityBandwidthSchema = discriminatedUnion('kind', [
  strictObject({
    kind: literal(DensityBandwidthKind.Silverman).describe(
      'Bandwidth strategy discriminator: compute Gaussian KDE bandwidth with Silverman rule of thumb',
    ),
  }).describe('Silverman bandwidth strategy'),
  strictObject({
    kind: literal(DensityBandwidthKind.Value).describe(
      'Bandwidth strategy discriminator: use an explicit positive numeric bandwidth',
    ),
    value: PositiveNumberSchema.describe('Explicit positive finite KDE bandwidth in source data units'),
  }).describe('Explicit bandwidth strategy'),
]).describe('Density transform bandwidth strategy');

/** 按组生成一维 Gaussian KDE 采样行的变换配置 */
export const DensityParamsSchema = strictObject({
  field: NonBlankStringSchema.describe('Continuous source field used as the one-dimensional KDE sample value'),
  groupBy: GroupBySchema,
  bandwidth: DensityBandwidthSchema.optional().describe('KDE bandwidth strategy; default Silverman rule of thumb'),
  sampleCount: number()
    .int()
    .min(2)
    .optional()
    .describe('Number of evenly spaced density samples emitted for each group; default 64'),
  extent: tuple([number(), number()])
    .optional()
    .describe(
      'Sample between these two endpoints when the requested interval is fixed. Omit for the observed extent padded by three bandwidths.',
    ),
  xAs: NonBlankStringSchema.describe('Output field receiving each density sample position'),
  densityAs: NonBlankStringSchema.describe('Output field receiving each KDE density value'),
})
  .superRefine((operation, ctx) => {
    if (operation.extent !== undefined && operation.extent[0] >= operation.extent[1]) {
      ctx.addIssue({
        code: 'custom',
        path: ['extent'],
        message: 'density extent lower bound must be less than upper bound',
      });
    }

    if (operation.xAs === operation.densityAs) {
      ctx.addIssue({
        code: 'custom',
        path: ['densityAs'],
        message: 'density output fields xAs and densityAs must be different',
      });
    }

    for (const [index, field] of (operation.groupBy ?? []).entries()) {
      if (field === operation.xAs || field === operation.densityAs) {
        ctx.addIssue({
          code: 'custom',
          path: ['groupBy', index],
          message: `density output field must not overwrite groupBy field "${field}"`,
        });
      }
    }
  })
  .describe('Density transform: sample one-dimensional Gaussian KDE rows');

/** DensityTransformSchema 的完整变换操作契约 */
export const DensityTransformSchema = createTransformSchema(BuiltinDataTransform.Density, DensityParamsSchema).describe(
  'Emit KDE samples per group. A fixed sampling interval belongs in extent, not bandwidth or sampleCount.',
);

/** 按组拟合并生成预测采样行的变换配置 */
export const SmoothParamsSchema = strictObject({
  x: NonBlankStringSchema.describe('Continuous source field used as the independent x value'),
  y: NonBlankStringSchema.describe('Continuous source field used as the dependent y value'),
  groupBy: GroupBySchema,
  method: RegressionMethodSchema.optional().describe('Smooth method; default ordinary least-squares linear regression'),
  sampleCount: number()
    .int()
    .min(2)
    .optional()
    .describe('Number of evenly spaced trend samples emitted for each group; default 64'),
  extent: tuple([number(), number()])
    .optional()
    .describe('Optional trend sampling extent [min, max]; omitted means the observed finite x range'),
  xAs: NonBlankStringSchema.describe('Output field receiving each trend sample x position'),
  yAs: NonBlankStringSchema.describe('Output field receiving each predicted y value'),
})
  .superRefine((operation, ctx) => {
    if (operation.extent !== undefined && operation.extent[0] >= operation.extent[1]) {
      ctx.addIssue({
        code: 'custom',
        path: ['extent'],
        message: 'smooth extent lower bound must be less than upper bound',
      });
    }

    if (operation.xAs === operation.yAs) {
      ctx.addIssue({
        code: 'custom',
        path: ['yAs'],
        message: 'smooth output fields xAs and yAs must be different',
      });
    }

    for (const [index, field] of (operation.groupBy ?? []).entries()) {
      if (field === operation.xAs || field === operation.yAs) {
        ctx.addIssue({
          code: 'custom',
          path: ['groupBy', index],
          message: `smooth output field must not overwrite groupBy field "${field}"`,
        });
      }
    }
  })
  .describe('Smooth transform: sample regression trend rows');

/** SmoothTransformSchema 的完整变换操作契约 */
export const SmoothTransformSchema = createTransformSchema(BuiltinDataTransform.Smooth, SmoothParamsSchema).describe(
  'SmoothTransform operation',
);

/** 校验按 kind 区分的内置数据变换操作 */
export const BuiltinTransformSchema = discriminatedUnion('kind', [
  SortTransformSchema,
  SummarizeTransformSchema,
  SelectTransformSchema,
  AnnotateTransformSchema,
  StackTransformSchema,
  BinTransformSchema,
  NormalizeTransformSchema,
  DeriveIntervalTransformSchema,
  RelateTransformSchema,
  JitterTransformSchema,
  DensityTransformSchema,
  SmoothTransformSchema,
]).describe('Built-in data transform operation');

/** 校验带 JSON 参数的自定义数据变换操作 */
export const ExternalTransformSchema = strictObject({
  kind: createOpenStringSchema(BuiltinDataTransform)
    .refine(kind => !RESERVED_TRANSFORM_KINDS.has(kind), {
      message: 'external transform kind must not collide with a built-in or removed transform kind',
    })
    .describe('Discriminator: custom transform kind'),
  params: record(string(), JsonValueSchema).describe('JSON object containing custom transform parameters'),
}).describe('Custom transform operation with JSON parameters');

/** 校验内置或自定义的数据变换声明 */
export const TransformSchema = union([BuiltinTransformSchema, ExternalTransformSchema]).describe(
  'One row transformation. In summarize, select and annotate, groupBy names the independent group keys. Summarize emits metric rows; select keeps only chosen rows; annotate keeps every row, including unselected ones, and broadcasts metrics or a representative’s value or rank through selectors. Use select.params.selector for a custom row selector; its kind is not a transform kind.',
);
