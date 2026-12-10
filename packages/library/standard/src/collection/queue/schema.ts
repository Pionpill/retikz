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

/** 队首到队尾的排列方向与间距 */
export const QueueLayoutSchema = strictObject({
  direction: zodEnum(['up', 'down', 'left', 'right']).default('right').describe('Direction from front to back.'),
  gap: NonNegativeNumberSchema.default(8).describe('Distance between adjacent cells.'),
});

/** 开放边框复用 Core Path 外观，不开放结构与身份字段 */
export const QueueBorderSchema = OpenBorderSchema;

/** 队列的空格或符号格骨架，与一维集合共用输入契约 */
export const QueueSkeletonSchema = LinearCellSkeletonSchema;

const QueueBaseSchema = CompositeBaseSchema.extend({
  namespace: literal('standard').describe('Standard collection namespace.'),
  type: literal('queue').describe('Static queue discriminator.'),
  ...ScopePropsSchema.shape,
  label: NodeSchema.shape.label,
  arrow: CollectionArrowSchema,
  border: union([boolean(), QueueBorderSchema])
    .default(true)
    .describe('Two separate side borders with both ends open; false hides the border without changing padding.'),
  padding: SurfaceSchema.shape.padding
    .unwrap()
    .default(8)
    .describe('Space around the cell envelope, independent of cell padding and border visibility.'),
  layout: QueueLayoutSchema.optional().describe('Collection direction and spacing.'),
  defaultCell: CellDefaultSchema.optional(),
});

/** 显式单元入口 */
const QueueItemsSchema = QueueBaseSchema.extend({
  items: array(union([string(), CellSchema])).describe('Cells ordered from front to back.'),
  data: never().optional(),
  skeleton: never().optional(),
  dataExpand: never().optional(),
});

/** JSON 数据入口 */
const QueueDataSchema = QueueBaseSchema.extend({
  data: array(JsonValueSchema).readonly().describe('JSON values ordered from front to back.'),
  items: never().optional(),
  skeleton: never().optional(),
  dataExpand: DataExpandSchema,
});

/** 骨架入口 */
const QueueSkeletonInputSchema = QueueBaseSchema.extend({
  skeleton: QueueSkeletonSchema,
  items: never().optional(),
  data: never().optional(),
  dataExpand: never().optional(),
});

/** 有序单元、JSON 数据与骨架互斥的静态输入 */
export const QueueSchema: ZodUnion<
  readonly [typeof QueueItemsSchema, typeof QueueDataSchema, typeof QueueSkeletonInputSchema]
> = union([QueueItemsSchema, QueueDataSchema, QueueSkeletonInputSchema])
  .superRefine((node, context) => {
    const ids = new Set<string>();
    node.items?.forEach((cell, index) => {
      if (typeof cell === 'string' || cell.id === undefined) return;
      if (ids.has(cell.id))
        context.addIssue({ code: 'custom', path: ['items', index, 'id'], message: `Duplicate cell id '${cell.id}'.` });
      ids.add(cell.id);
    });
  })
  .describe('Static queue presentation ordered from front to back.');

export type IRQueueLayout = input<typeof QueueLayoutSchema>;
export type IRQueueBorder = input<typeof QueueBorderSchema>;
export type IRQueueSkeleton = input<typeof QueueSkeletonSchema>;

/** 队首到队尾的稀疏 Source，三种输入互斥 */
export type IRQueue = Omit<
  input<typeof QueueSchema>,
  keyof IRScopeProps | 'items' | 'data' | 'skeleton' | 'dataExpand'
> &
  IRScopeProps &
  (
    | {
        /** 显式单格，最后一项为队尾 */ items: Array<string | IRCell>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** JSON 数据，按队首到队尾排列 */ data: NonNullable<input<typeof QueueSchema>['data']>;
        items?: never;
        skeleton?: never;
        /** 嵌套数据展开选择 */ dataExpand?: input<typeof QueueSchema>['dataExpand'];
      }
    | { /** 无真实数据的单格骨架 */ skeleton: IRQueueSkeleton; items?: never; data?: never; dataExpand?: never }
  );
