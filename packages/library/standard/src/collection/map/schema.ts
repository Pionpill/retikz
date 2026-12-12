import { CompositeBaseSchema, NodeSchema, ScopePropsSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { JsonObjectSchema } from '@retikz/foundation';
import { LayoutRowColumnGapSchema } from '@retikz/layout';
import { array, literal, never, strictObject, string, union } from 'zod';
import type { input } from 'zod';

import { DataExpandSchema } from '../_cell/data';
import { CellSchema, CellDefaultSchema } from '../_cell/schema';
import type { IRCell } from '../_cell/schema';

/** 键值映射全局单元格默认配置的校验 schema，支持设置所有单元格共享的默认样式与布局，并分别针对键列与值列覆盖默认值 */
export const MapCellDefaultSchema = CellDefaultSchema.extend({
  key: CellDefaultSchema.optional().describe('Key cell defaults overriding shared cell fields.'),
  value: CellDefaultSchema.optional().describe('Value cell defaults overriding shared cell fields.'),
}).describe('Shared cell defaults with key and value role overrides.');

/** 键值映射两列排布布局的校验 schema，定义统一间距或独立的行间距与列间距（默认 `2`） */
export const MapLayoutSchema = strictObject({
  gap: LayoutRowColumnGapSchema.default(2).describe('Uniform or separate row and column gaps between cells.'),
}).describe('Map two-column spacing.');

/** 键值映射单条展示记录的校验 schema，由键单元格与值单元格组成，允许不同条目使用相同的展示键文本 */
export const MapEntrySchema = strictObject({
  key: union([string(), CellSchema]).describe('Text or drawable content for the key cell.'),
  value: union([string(), CellSchema]).describe('Text or drawable content for the value cell.'),
}).describe('One key/value display pair; displayed keys may repeat.');

/** 键值映射示意骨架的校验 schema，仅按顺序声明键侧纯文本标签，对应的值单元格保持空内容 */
export const MapSkeletonSchema = strictObject({
  keys: array(string()).describe(
    'Ordered plain-text keys; repeated and empty keys are allowed. Values have no content.',
  ),
}).describe('Schematic key/value rows without real data.');

const MapBaseSchema = CompositeBaseSchema.extend({
  namespace: literal('standard').describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('map').describe('Composite type for the map presentation.'),
  ...ScopePropsSchema.shape,
  skeleton: MapSkeletonSchema.optional().describe(
    'Schematic structure without real data; excludes other content inputs.',
  ),
  entries: array(MapEntrySchema).optional().describe('Ordered key/value pairs, not a JavaScript Map.'),
  data: JsonObjectSchema.optional().describe(
    'JSON object rendered recursively in own enumerable key order; mutually exclusive with entries.',
  ),
  label: NodeSchema.shape.label,
  layout: MapLayoutSchema.optional(),
  defaultCell: MapCellDefaultSchema.optional(),
});

/**
 * 键值映射复合组件完整 IR 的校验 schema
 * @description 支持 `entries`、`data` 与 `skeleton` 三种互斥的内容入口；在 `entries` 入口下还会校验所有显式声明的键格与值格 `id` 全局唯一
 */
export const MapSchema = union([
  MapBaseSchema.required({ entries: true })
    .extend({
      skeleton: never().optional().describe('Not accepted in this input branch.'),
      data: never().optional().describe('Not accepted in this input branch.'),
      dataExpand: never().optional().describe('Not accepted in this input branch.'),
    })
    .superRefine((node, context) => {
      const seen = new Set<string>();
      node.entries.forEach((entry, index) => {
        for (const role of ['key', 'value'] as const) {
          const cell = entry[role];
          const id = typeof cell === 'string' ? undefined : cell.id;
          if (id === undefined) continue;
          if (seen.has(id))
            context.addIssue({
              code: 'custom',
              path: ['entries', index, role, 'id'],
              message: `Duplicate cell id '${id}'.`,
            });

          seen.add(id);
        }
      });
    }),
  MapBaseSchema.required({ data: true }).extend({
    skeleton: never().optional().describe('Not accepted in this input branch.'),
    entries: never().optional().describe('Not accepted in this input branch.'),
    dataExpand: DataExpandSchema,
  }),
  MapBaseSchema.required({ skeleton: true }).extend({
    entries: never().optional().describe('Not accepted in this input branch.'),
    data: never().optional().describe('Not accepted in this input branch.'),
    dataExpand: never().optional().describe('Not accepted in this input branch.'),
  }),
]).describe('Two-column ordered key/value presentation from entries, JSON data, or a schematic skeleton.');

/** 键值映射复合组件的输入 IR 类型，支持通过 `entries`、`data` 或 `skeleton` 三种互斥方式声明有序两列键值对 */
export type IRMap = Omit<input<typeof MapSchema>, keyof IRScopeProps | 'entries' | 'data' | 'dataExpand' | 'skeleton'> &
  IRScopeProps &
  (
    | {
        /** 按展示顺序排列的显式键值对列表，与 `data`、`skeleton` 互斥；允许不同条目使用相同的展示键 */
        entries: Array<{
          /** 当前条目的键侧纯文本或单元格声明 */
          key: string | IRCell;
          /** 当前条目的值侧纯文本或单元格声明 */
          value: string | IRCell;
        }>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 待按自有可枚举键顺序递归展示的 JSON 对象，与 `entries`、`skeleton` 互斥；不会自动派生单元格标识 */
        data: NonNullable<input<typeof MapSchema>['data']>;
        entries?: never;
        skeleton?: never;
        /**
         * 嵌套非空 JSON 对象与数组的展开策略；设为 `true` 时全部递归展开，设为 `false` 时全部渲染为纯文本，也可传入组件名数组选择仅展开 `'map'` 或 `'array'`
         * @default true
         */
        dataExpand?: input<typeof MapSchema>['dataExpand'];
      }
    | {
        /** 不含真实数据的键值映射示意骨架，与 `entries`、`data` 互斥 */
        skeleton: NonNullable<input<typeof MapSchema>['skeleton']>;
        entries?: never;
        data?: never;
        dataExpand?: never;
      }
  );
