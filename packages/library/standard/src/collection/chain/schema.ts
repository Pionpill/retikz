import { CompositeBaseSchema, NodeSchema, ScopePropsSchema, PathSchema, FoldStepSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { JsonValueSchema, NonNegativeIntegerSchema, PositiveNumberSchema } from '@retikz/foundation';
import { strictObject, enum as zodEnum, union, literal, string, array, never } from 'zod';
import type { ZodArray, ZodObject, ZodUnion, ZodString, input } from 'zod';

import { DataExpandSchema } from '../_cell/data';
import { CellSchema, CellDefaultSchema } from '../_cell/schema';
import type { IRCell } from '../_cell/schema';

/** 链式自动连接可覆盖的路径表现属性 schema，排除路径类型、标识、子步骤与几何形态等结构字段 */
export const ChainPathSchema = PathSchema.omit({ type: true, id: true, children: true, kind: true, kindOptions: true });

/** 链式自动连接配置的校验 schema，支持自动通道、直线、两段折线与带折点比例的三段折线（默认路由为 `'auto'`） */
export const ChainConnectionSchema = union([
  strictObject({
    route: zodEnum(['auto', 'straight'])
      .default('auto')
      .describe('Connection routing; auto reserves branch corridors.'),
    fraction: never().optional(),
    path: ChainPathSchema.optional(),
  }),
  strictObject({
    route: FoldStepSchema.options[0].shape.via,
    fraction: never().optional(),
    path: ChainPathSchema.optional(),
  }),
  strictObject({
    route: FoldStepSchema.options[1].shape.via,
    fraction: FoldStepSchema.options[1].shape.fraction,
    path: ChainPathSchema.optional(),
  }),
]);

/** 并行块及串并联序列的结构排布 schema，定义主轴间距（默认 `24`）、分支间距（默认 `24`）、分支基线对齐（默认 `'center'`）、步骤对齐策略（默认 `'steps'`）与短支路位置（默认 `'start'`） */
export const ChainParallelLayoutSchema = strictObject({
  gap: PositiveNumberSchema.default(24).describe('Main-axis clearance between items.'),
  branchGap: PositiveNumberSchema.default(24).describe('Cross-axis clearance between branches.'),
  branchAlign: union([zodEnum(['start', 'center', 'end']), strictObject({ branch: NonNegativeIntegerSchema })])
    .default('center')
    .describe('Branch envelope alignment or main branch index.'),
  spacing: zodEnum(['independent', 'steps'])
    .default('steps')
    .describe('Independent branch sequences or shared immediate-step tracks.'),
  justify: zodEnum(['start', 'center', 'end']).default('start').describe('Short branch position in the shared span.'),
});

/** 链式组件根级布局的校验 schema，在并行排布参数基础上补充主轴延展方向 `direction`（默认 `'right'`） */
export const ChainLayoutSchema = strictObject({
  ...ChainParallelLayoutSchema.shape,
  direction: zodEnum(['right', 'down']).default('right').describe('Main chain direction.'),
});

/** 链式结构单个单元格的校验 schema，在通用单元格结构上要求通过 `kind: 'cell'` 与并行块区分 */
export const ChainCellSchema = CellSchema.extend({ kind: literal('cell') });

/** 链式结构递归并行分支块的校验 schema，要求至少包含两条非空分支，并允许按层级局部覆盖布局与连接配置 */
export const ChainParallelSchema = strictObject({
  kind: literal('parallel'),
  get branches(): ZodArray<
    ZodObject<{
      items: ZodArray<ZodUnion<readonly [ZodString, typeof ChainCellSchema, typeof ChainParallelSchema]>>;
    }>
  > {
    return array(strictObject({ items: array(union([string(), ChainCellSchema, ChainParallelSchema])).min(1) })).min(2);
  },
  layout: strictObject({
    gap: ChainParallelLayoutSchema.shape.gap.unwrap().optional(),
    branchGap: ChainParallelLayoutSchema.shape.branchGap.unwrap().optional(),
    branchAlign: ChainParallelLayoutSchema.shape.branchAlign.unwrap().optional(),
    spacing: ChainParallelLayoutSchema.shape.spacing.unwrap().optional(),
    justify: ChainParallelLayoutSchema.shape.justify.unwrap().optional(),
  }).optional(),
  defaultConnection: union([
    ChainConnectionSchema.options[0].extend({
      route: ChainConnectionSchema.options[0].shape.route.unwrap().optional(),
    }),
    ChainConnectionSchema.options[1],
    ChainConnectionSchema.options[2],
  ]).optional(),
});

/** 链式序列中单个步骤项的校验 schema，支持纯文本简写、显式单元格对象或嵌套并行分支块 */
export const ChainItemSchema = union([string(), ChainCellSchema, ChainParallelSchema]);

/** 链式示意骨架中递归并行分支的校验 schema，要求至少包含两条由纯文本标签或嵌套分支组成的非空支路 */
export const ChainSkeletonBranchSchema = strictObject({
  get branches(): ZodArray<ZodArray<ZodUnion<readonly [ZodString, typeof ChainSkeletonBranchSchema]>>> {
    return array(array(union([string(), ChainSkeletonBranchSchema])).min(1)).min(2);
  },
});

/** 链式示意骨架的校验 schema，在空单元格计数 `count`、线性标签列表 `labels` 与含并行分支的递归结构 `items` 三种形态间互斥 */
export const ChainSkeletonSchema = union([
  strictObject({ count: NonNegativeIntegerSchema, labels: never().optional(), items: never().optional() }),
  strictObject({ labels: array(string()), count: never().optional(), items: never().optional() }),
  strictObject({
    items: array(union([string(), ChainSkeletonBranchSchema])),
    count: never().optional(),
    labels: never().optional(),
  }),
]);

const ChainBaseSchema = CompositeBaseSchema.extend({
  namespace: literal('standard').describe('Standard collection namespace.'),
  type: literal('chain').describe('Series-parallel chain discriminator.'),
  ...ScopePropsSchema.shape,
  defaultConnection: ChainConnectionSchema.optional().describe('Connection routing and path presentation.'),
  label: NodeSchema.shape.label,
  layout: ChainLayoutSchema.optional().describe('Chain direction, branch placement and spacing.'),
  defaultCell: CellDefaultSchema.optional(),
});

/** 链式组件显式步骤入口 `items` 的校验 schema，拒绝与 `data`、`skeleton` 或 `dataExpand` 同时出现 */
const ChainItemsSchema = ChainBaseSchema.extend({
  items: array(ChainItemSchema).describe('Explicit sequential cells and nested parallel branches.'),
  data: never().optional().describe('Unavailable with this input form.'),
  skeleton: never().optional().describe('Unavailable with this input form.'),
  dataExpand: never().optional().describe('Unavailable with this input form.'),
});

/** 链式组件 JSON 数据入口 `data` 的校验 schema，支持配置 `dataExpand` 并拒绝与 `items`、`skeleton` 同时出现 */
const ChainDataSchema = ChainBaseSchema.extend({
  data: array(JsonValueSchema).describe('JSON values expanded into sequential cells.'),
  items: never().optional().describe('Unavailable with this input form.'),
  skeleton: never().optional().describe('Unavailable with this input form.'),
  dataExpand: DataExpandSchema.optional().describe('Nested data expansion policy for the data input.'),
});

/** 链式组件示意骨架入口 `skeleton` 的校验 schema，拒绝与 `items`、`data` 或 `dataExpand` 同时出现 */
const ChainSkeletonInputSchema = ChainBaseSchema.extend({
  skeleton: ChainSkeletonSchema.describe('Schematic chain structure without data content.'),
  items: never().optional().describe('Unavailable with this input form.'),
  data: never().optional().describe('Unavailable with this input form.'),
  dataExpand: never().optional().describe('Unavailable with this input form.'),
});

/**
 * 链式复合组件完整 IR 的校验 schema
 * @description 支持 `items`、`data` 与 `skeleton` 三种互斥内容入口，并递归校验结构不变量：每个并行块前后都必须紧邻单元格（不能位于序列首尾或两个并行块直接相连），且通过 `{ branch }` 指定的主分支下标不能超出当前并行块的分支数
 */
export const ChainSchema: ZodUnion<
  readonly [typeof ChainItemsSchema, typeof ChainDataSchema, typeof ChainSkeletonInputSchema]
> = union([ChainItemsSchema, ChainDataSchema, ChainSkeletonInputSchema]).superRefine((value, ctx) => {
  const fail = (path: Array<string | number>, message: string) => ctx.addIssue({ code: 'custom', path, message });

  const visit = (
    items: Array<input<typeof ChainItemSchema>>,
    path: Array<string | number>,
    align: input<typeof ChainParallelLayoutSchema>['branchAlign'],
    skeletonMode = false,
  ) => {
    items.forEach((item, i) => {
      if (typeof item === 'string' || item.kind === 'cell') return;

      const isCell = (index: number) => {
        const v = items.at(index < 0 ? items.length : index);
        return v !== undefined && (typeof v === 'string' || v.kind === 'cell');
      };

      if (!isCell(i - 1) || !isCell(i + 1))
        fail([...path, i], 'Parallel blocks require adjacent cells before and after.');
      const selected = item.layout?.branchAlign ?? align;
      if (typeof selected === 'object' && selected.branch >= item.branches.length)
        fail([...path, i, 'layout', 'branchAlign'], 'Main branch index is out of range.');
      item.branches.forEach((branch, j) =>
        visit(branch.items, [...path, i, 'branches', j, ...(skeletonMode ? [] : ['items'])], selected, skeletonMode),
      );
    });
  };

  if (value.items) visit(value.items, ['items'], value.layout?.branchAlign);
  const skeleton = value.skeleton;
  if (skeleton?.items) {
    const convert = (
      items: Array<input<typeof ChainSkeletonBranchSchema> | string>,
    ): Array<input<typeof ChainItemSchema>> =>
      items.map(item =>
        typeof item === 'string'
          ? item
          : { kind: 'parallel', branches: item.branches.map(branchItems => ({ items: convert(branchItems) })) },
      );
    visit(convert(skeleton.items), ['skeleton', 'items'], value.layout?.branchAlign, true);
  }
});

/** 链式序列中的单个步骤输入类型，支持纯文本简写、显式单元格声明或嵌套并行分支块 */
export type IRChainItem =
  | string
  | (IRCell & {
      /** 节点判别字段，标识当前项为单个链式单元格 */
      kind: 'cell';
    })
  | IRChainParallel;

/** 链式并行分支块的输入声明类型，支持嵌套递归步骤及当前块生效的局部布局与连接覆盖 */
export type IRChainParallel = Omit<input<typeof ChainParallelSchema>, 'branches'> & {
  /** 按交叉轴顺序排列的并行分支列表，至少包含两条非空支路 */
  branches: Array<{
    /** 当前分支内按顺序依次连接的递归链项列表 */
    items: Array<IRChainItem>;
  }>;
};

/** 链式自动连接的输入配置类型，控制路由策略、三段折线折点比例与路径样式覆盖 */
export type IRChainConnection = input<typeof ChainConnectionSchema>;

/** 链式组件根级布局的输入配置类型，控制主轴方向、步骤间距、分支间距与对齐策略 */
export type IRChainLayout = input<typeof ChainLayoutSchema>;

/** 链式示意骨架的输入声明类型，支持空单元数量、纯文本标签序列或递归并行分支结构 */
export type IRChainSkeleton = input<typeof ChainSkeletonSchema>;

/** 链式复合组件的输入 IR 类型，支持通过 `items`、`data` 或 `skeleton` 三种互斥方式声明串并联流程 */
export type IRChain = Omit<input<typeof ChainSchema>, keyof IRScopeProps | 'items'> &
  IRScopeProps &
  (
    | {
        /** 显式声明的串并联步骤序列，与 `data`、`skeleton` 互斥 */
        items: Array<IRChainItem>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        items?: never;
        /** 待依次展开为线性单元格的 JSON 数据数组，与 `items`、`skeleton` 互斥 */
        data: NonNullable<input<typeof ChainSchema>['data']>;
        skeleton?: never;
        /**
         * 嵌套非空 JSON 对象与数组的展开策略，仅在 `data` 入口生效；设为 `true` 时全部递归展开，设为 `false` 时全部渲染为纯文本，也可传入组件名数组选择仅展开 `'map'` 或 `'array'`
         * @default true
         */
        dataExpand?: input<typeof ChainSchema>['dataExpand'];
      }
    | {
        items?: never;
        data?: never;
        /** 不含真实数据的链式示意骨架，与 `items`、`data` 互斥 */
        skeleton: IRChainSkeleton;
        dataExpand?: never;
      }
  );
