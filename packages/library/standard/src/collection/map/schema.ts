import { CompositeBaseSchema, NodeSchema, ScopePropsSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { JsonObjectSchema } from '@retikz/foundation';
import { LayoutRowColumnGapSchema } from '@retikz/layout';
import { array, literal, never, strictObject, string, union } from 'zod';
import type { input } from 'zod';

import { DataExpandSchema } from '../_cell/data';
import { CellSchema, CellDefaultSchema } from '../_cell/schema';
import type { IRCell } from '../_cell/schema';

/** Map 共享单格配置与键值角色覆盖 */
export const MapCellDefaultSchema = CellDefaultSchema.extend({
  key: CellDefaultSchema.optional().describe('Key cell defaults overriding shared cell fields.'),
  value: CellDefaultSchema.optional().describe('Value cell defaults overriding shared cell fields.'),
}).describe('Shared cell defaults with key and value role overrides.');

/** Map 的行列间距 */
export const MapLayoutSchema = strictObject({
  gap: LayoutRowColumnGapSchema.default(2).describe('Uniform or separate row and column gaps between cells.'),
}).describe('Map two-column spacing.');

/** 校验由键格和值格组成的一条展示记录；展示键允许重复 */
export const MapEntrySchema = strictObject({
  key: union([string(), CellSchema]).describe('Text or drawable content for the key cell.'),
  value: union([string(), CellSchema]).describe('Text or drawable content for the value cell.'),
}).describe('One key/value display pair; displayed keys may repeat.');

/** 校验仅提供有序键标签的 Map 骨架，值格保持无内容 */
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

/** 校验键值集合的显式条目、JSON 数据或骨架输入，并拒绝混用互斥来源 */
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

/** 稀疏 Map Source，展示键允许重复 */
export type IRMap = Omit<input<typeof MapSchema>, keyof IRScopeProps | 'entries' | 'data' | 'dataExpand' | 'skeleton'> &
  IRScopeProps &
  (
    | {
        /** 显式键值单元格 */ entries: Array<{
          /** 当前条目的键侧文本或单元格声明 */
          key: string | IRCell;
          /** 当前条目的值侧文本或单元格声明 */
          value: string | IRCell;
        }>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 递归展示 JSON 对象，不推导单元格 id */ data: NonNullable<input<typeof MapSchema>['data']>;
        entries?: never;
        skeleton?: never;
        /** 嵌套对象与数组的展开选择；true 全部展开，false 全部显示为文本，数组选择 map / array
         * @default true
         */
        dataExpand?: input<typeof MapSchema>['dataExpand'];
      }
    | {
        /** 无真实数据的示意骨架，与 data 及显式结构互斥 */
        skeleton: NonNullable<input<typeof MapSchema>['skeleton']>;
        entries?: never;
        data?: never;
        dataExpand?: never;
      }
  );
