import { CompositeBaseSchema, NodeSchema, ScopePropsSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { JsonValueSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import { array, boolean, enum as zodEnum, literal, never, strictObject, string, union } from 'zod';
import type { ZodUnion, input } from 'zod';

import { SurfaceSchema } from '../../presentation/surface';
import { DataExpandSchema } from '../_cell/data';
import {
  LinearCellSkeletonSchema,
  CellSchema,
  CellDefaultSchema,
  OpenBorderSchema,
  CollectionArrowSchema,
} from '../_cell/schema';
import type { IRCell } from '../_cell/schema';

/** 校验栈的堆叠布局配置，包含栈底到栈顶的方向（`direction` 默认 `'up'`）、是否对调操作箭头侧向（`reverseArrows` 默认 `false`）与相邻单元格间距（`gap` 默认 `8`） */
export const StackLayoutSchema = strictObject({
  direction: zodEnum(['up', 'down', 'left', 'right']).default('up').describe('Direction from bottom to top.'),
  reverseArrows: boolean().default(false).describe('Swap operation arrow sides without changing flow or cell order.'),
  gap: NonNegativeNumberSchema.default(8).describe('Distance between adjacent cells.'),
});

/** 校验栈的三边封闭、栈顶开放边框的路径外观配置，复用核心路径样式属性并由栈自身控制边框几何形状 */
export const StackBorderSchema = OpenBorderSchema;

/** 校验栈的骨架占位输入，支持指定空格数量（`count`）或格内符号文本数组（`labels`），两种方式互斥 */
export const StackSkeletonSchema = LinearCellSkeletonSchema;

const StackBaseSchema = CompositeBaseSchema.extend({
  namespace: literal('standard').describe('Standard collection namespace.'),
  type: literal('stack').describe('Static stack discriminator.'),
  ...ScopePropsSchema.shape,
  label: NodeSchema.shape.label,
  arrow: CollectionArrowSchema,
  border: union([boolean(), StackBorderSchema])
    .default(true)
    .describe('Open three-sided border; false hides the border without changing padding.'),
  padding: SurfaceSchema.shape.padding
    .unwrap()
    .default(8)
    .describe('Space around the cell envelope, independent of cell padding and border visibility.'),
  layout: StackLayoutSchema.optional().describe('Collection direction and spacing.'),
  defaultCell: CellDefaultSchema.optional(),
});

/** 栈的显式单元格输入分支 */
const StackItemsSchema = StackBaseSchema.extend({
  items: array(union([string(), CellSchema])).describe('Cells ordered from bottom to top.'),
  data: never().optional(),
  skeleton: never().optional(),
  dataExpand: never().optional(),
});

/** 栈的 JSON 数据输入分支 */
const StackDataSchema = StackBaseSchema.extend({
  data: array(JsonValueSchema).readonly().describe('JSON values ordered from bottom to top.'),
  items: never().optional(),
  skeleton: never().optional(),
  dataExpand: DataExpandSchema,
});

/** 栈的骨架占位输入分支 */
const StackSkeletonInputSchema = StackBaseSchema.extend({
  skeleton: StackSkeletonSchema,
  items: never().optional(),
  data: never().optional(),
  dataExpand: never().optional(),
});

/**
 * 校验栈（Stack）组件的完整声明输入，按栈底到栈顶顺序接收显式单元格（`items`）、JSON 数据（`data`）或骨架占位（`skeleton`）三种互斥数据源，最后一项位于开放的栈顶端
 *
 * 校验显式单元格的 `id` 在同一栈内不重复
 */
export const StackSchema: ZodUnion<
  readonly [typeof StackItemsSchema, typeof StackDataSchema, typeof StackSkeletonInputSchema]
> = union([StackItemsSchema, StackDataSchema, StackSkeletonInputSchema])
  .superRefine((node, context) => {
    const ids = new Set<string>();
    node.items?.forEach((cell, index) => {
      if (typeof cell === 'string' || cell.id === undefined) return;
      if (ids.has(cell.id))
        context.addIssue({ code: 'custom', path: ['items', index, 'id'], message: `Duplicate cell id '${cell.id}'.` });
      ids.add(cell.id);
    });
  })
  .describe('Static stack presentation with the last input cell at the open end.');

/** 栈的堆叠方向、操作箭头侧向与单元格间距的声明配置 */
export type IRStackLayout = input<typeof StackLayoutSchema>;

/** 栈的三边开放边框路径外观配置 */
export type IRStackBorder = input<typeof StackBorderSchema>;

/** 栈不含真实数据时的骨架占位配置，可按数量生成空白格或按文本生成符号格 */
export type IRStackSkeleton = input<typeof StackSkeletonSchema>;

/** 栈（Stack）组件的声明式输入类型，单元格按栈底到栈顶顺序排列（最后一项位于开放端），支持 `items`、`data`、`skeleton` 三种互斥数据源并继承容器作用域属性 */
export type IRStack = Omit<
  input<typeof StackSchema>,
  keyof IRScopeProps | 'items' | 'data' | 'skeleton' | 'dataExpand'
> &
  IRScopeProps &
  (
    | {
        /** 显式声明的单元格数组，按栈底到栈顶排列，最后一项为栈顶 */
        items: Array<string | IRCell>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 按栈底到栈顶排列的 JSON 数据数组，嵌套结构按 `dataExpand` 决定是否展开 */
        data: NonNullable<input<typeof StackSchema>['data']>;
        items?: never;
        skeleton?: never;
        /**
         * 控制单元格内嵌套 JSON 对象与数组的展开方式，为 `true` 时展开全部非空嵌套结构，为 `false` 时保持文本形式，也可传数组仅展开指定类型
         *
         * @default true
         */
        dataExpand?: input<typeof StackSchema>['dataExpand'];
      }
    | {
        /** 不含真实数据的栈骨架配置，用于生成空白格或符号占位格 */
        skeleton: IRStackSkeleton;
        items?: never;
        data?: never;
        dataExpand?: never;
      }
  );
