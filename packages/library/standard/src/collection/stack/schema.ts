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

/** 栈底到栈顶的堆叠方向与间距 */
export const StackLayoutSchema = strictObject({
  direction: zodEnum(['up', 'down', 'left', 'right']).default('up').describe('Direction from bottom to top.'),
  reverseArrows: boolean().default(false).describe('Swap operation arrow sides without changing flow or cell order.'),
  gap: NonNegativeNumberSchema.default(8).describe('Distance between adjacent cells.'),
});

/** 开放边框复用 Core Path 外观，不开放结构与身份字段 */
export const StackBorderSchema = OpenBorderSchema;

/** 栈的空格或符号格骨架，与一维集合共用输入契约 */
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

/** 显式单元入口 */
const StackItemsSchema = StackBaseSchema.extend({
  items: array(union([string(), CellSchema])).describe('Cells ordered from bottom to top.'),
  data: never().optional(),
  skeleton: never().optional(),
  dataExpand: never().optional(),
});

/** JSON 数据入口 */
const StackDataSchema = StackBaseSchema.extend({
  data: array(JsonValueSchema).readonly().describe('JSON values ordered from bottom to top.'),
  items: never().optional(),
  skeleton: never().optional(),
  dataExpand: DataExpandSchema,
});

/** 骨架入口 */
const StackSkeletonInputSchema = StackBaseSchema.extend({
  skeleton: StackSkeletonSchema,
  items: never().optional(),
  data: never().optional(),
  dataExpand: never().optional(),
});

/** 有序单元、JSON 数据与骨架互斥的静态输入 */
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

export type IRStackLayout = input<typeof StackLayoutSchema>;
export type IRStackBorder = input<typeof StackBorderSchema>;
export type IRStackSkeleton = input<typeof StackSkeletonSchema>;

/** 栈底到栈顶的稀疏 Source，三种输入互斥 */
export type IRStack = Omit<
  input<typeof StackSchema>,
  keyof IRScopeProps | 'items' | 'data' | 'skeleton' | 'dataExpand'
> &
  IRScopeProps &
  (
    | {
        /** 显式单格，最后一项为栈顶 */ items: Array<string | IRCell>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** JSON 数据，按输入顺序堆叠 */ data: NonNullable<input<typeof StackSchema>['data']>;
        items?: never;
        skeleton?: never;
        /** 嵌套数据展开选择 */ dataExpand?: input<typeof StackSchema>['dataExpand'];
      }
    | { /** 无真实数据的单格骨架 */ skeleton: IRStackSkeleton; items?: never; data?: never; dataExpand?: never }
  );
