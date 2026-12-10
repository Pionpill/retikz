import { CompositeBaseSchema, NodeSchema, ScopePropsSchema, PathSchema, FoldStepSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { JsonValueSchema, NonNegativeIntegerSchema, PositiveNumberSchema } from '@retikz/foundation';
import { strictObject, enum as zodEnum, union, literal, string, array, never } from 'zod';
import type { ZodArray, ZodObject, ZodUnion, ZodString, input } from 'zod';

import { DataExpandSchema } from '../_cell/data';
import { CellSchema, CellDefaultSchema } from '../_cell/schema';
import type { IRCell } from '../_cell/schema';

/** 自动连接的非结构性路径属性 */
export const ChainPathSchema = PathSchema.omit({ type: true, id: true, children: true, kind: true, kindOptions: true });

/** 自动连接的路径与呈现覆盖 */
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

/** 并行块的结构排布 */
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

/** 根布局配置链方向与串并联排列 */
export const ChainLayoutSchema = strictObject({
  ...ChainParallelLayoutSchema.shape,
  direction: zodEnum(['right', 'down']).default('right').describe('Main chain direction.'),
});

/** 有内容或空内容的链单元 */
export const ChainCellSchema = CellSchema.extend({ kind: literal('cell') });

/** 递归有序分支，每个分支是显式序列 */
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

/** 完整序列中的文字、单元或并行块 */
export const ChainItemSchema = union([string(), ChainCellSchema, ChainParallelSchema]);

/** 只携带符号的递归并行骨架 */
export const ChainSkeletonBranchSchema = strictObject({
  get branches(): ZodArray<ZodArray<ZodUnion<readonly [ZodString, typeof ChainSkeletonBranchSchema]>>> {
    return array(array(union([string(), ChainSkeletonBranchSchema])).min(1)).min(2);
  },
});

/** 线性计数、线性符号和递归骨架互斥 */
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

/** 校验显式链单元入口 */
const ChainItemsSchema = ChainBaseSchema.extend({
  items: array(ChainItemSchema).describe('Explicit sequential cells and nested parallel branches.'),
  data: never().optional().describe('Unavailable with this input form.'),
  skeleton: never().optional().describe('Unavailable with this input form.'),
  dataExpand: never().optional().describe('Unavailable with this input form.'),
});

/** 校验 JSON 数据链入口 */
const ChainDataSchema = ChainBaseSchema.extend({
  data: array(JsonValueSchema).describe('JSON values expanded into sequential cells.'),
  items: never().optional().describe('Unavailable with this input form.'),
  skeleton: never().optional().describe('Unavailable with this input form.'),
  dataExpand: DataExpandSchema.optional().describe('Nested data expansion policy for the data input.'),
});

/** 校验骨架链入口 */
const ChainSkeletonInputSchema = ChainBaseSchema.extend({
  skeleton: ChainSkeletonSchema.describe('Schematic chain structure without data content.'),
  items: never().optional().describe('Unavailable with this input form.'),
  data: never().optional().describe('Unavailable with this input form.'),
  dataExpand: never().optional().describe('Unavailable with this input form.'),
});

/** 三入口与递归结构的 Source 真源 */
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

/** 递归结构复用精确 drawable 类型 */
export type IRChainItem =
  | string
  | (IRCell & {
      /** 标识单个链式单元，与并行分支区分 */
      kind: 'cell';
    })
  | IRChainParallel;

/** 完整分支保留递归 drawable 内容与局部覆盖 */
export type IRChainParallel = Omit<input<typeof ChainParallelSchema>, 'branches'> & {
  /** 按交叉轴顺序排列的非空支路 */
  branches: Array<{
    /** 当前并行分支中按顺序连接的递归链项 */
    items: Array<IRChainItem>;
  }>;
};

export type IRChainConnection = input<typeof ChainConnectionSchema>;

export type IRChainLayout = input<typeof ChainLayoutSchema>;

export type IRChainSkeleton = input<typeof ChainSkeletonSchema>;

/** 三种互斥输入共用 Core 作用域与单元内容契约 */
export type IRChain = Omit<input<typeof ChainSchema>, keyof IRScopeProps | 'items'> &
  IRScopeProps &
  (
    | {
        /** 显式链项序列，与数据和骨架入口互斥 */
        items: Array<IRChainItem>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        items?: never;
        /** 用于展开链项的数据，与显式链项和骨架入口互斥 */
        data: NonNullable<input<typeof ChainSchema>['data']>;
        skeleton?: never;
        /** 只对数据入口生效的展开策略 */
        dataExpand?: input<typeof ChainSchema>['dataExpand'];
      }
    | {
        items?: never;
        data?: never;
        /** 不含数据内容的链结构，与其它内容入口互斥 */
        skeleton: IRChainSkeleton;
        dataExpand?: never;
      }
  );
