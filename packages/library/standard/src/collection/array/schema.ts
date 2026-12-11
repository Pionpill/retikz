import { CompositeBaseSchema, NodeSchema, ScopePropsSchema } from '@retikz/core';
import type { IRChild, IRScopeProps } from '@retikz/core';
import { JsonValueSchema, NonBlankStringSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, boolean, enum as zodEnum, literal, never, strictObject, string, union } from 'zod';
import type { ZodType, input, output } from 'zod';

import { DataExpandSchema } from '../_cell/data';
import { CellSchema, CellStyleSchema, CellLayoutSchema, LinearCellSkeletonSchema } from '../_cell/schema';
import { CollectionIndexOptionsSchema, CollectionIndexStyleSchema } from '../_index';

/** Array 单元格的排列方向 */
export const ArrayDirection = { Row: 'row', Column: 'column' } as const;

/** 索引条相对单元格排列轴的位置 */
export const ArrayIndexPosition = { Before: 'before', After: 'after' } as const;

/** 直属单元格身份来源 */
export const ArrayCellIdMode = { Explicit: 'explicit', String: 'string', Index: 'index' } as const;

export type ArrayCellIdMode = ValueOf<typeof ArrayCellIdMode>;

export type ArrayDirection = ValueOf<typeof ArrayDirection>;

export type ArrayIndexPosition = ValueOf<typeof ArrayIndexPosition>;

/** 复用集合格外索引的文本样式约束 */
export const ArrayIndexStyleSchema = CollectionIndexStyleSchema;

/** 复用集合格外索引的编号、标签与位置约束 */
export const ArrayIndexOptionsSchema = CollectionIndexOptionsSchema;

/** 校验无真实数据的数组骨架：指定空格数量或按顺序提供格内标签 */
export const ArraySkeletonSchema = LinearCellSkeletonSchema;

/** Array 的逐格内容宽度模式，不改变 Map 共享单元格契约 */
export const ArrayCellLayoutSchema = CellLayoutSchema.extend({
  width: union([CellLayoutSchema.shape.width.unwrap(), literal('content')])
    .optional()
    .describe('Fixed border-box width, shared maximum auto width, or this cell content width plus padding.'),
});

/** Array 单格允许独立内容宽度 */
export const ArrayCellSchema = CellSchema.extend({
  layout: ArrayCellLayoutSchema.optional().describe('Sparse cell dimensions, padding and overflow overrides.'),
  style: CellStyleSchema.optional().describe('Sparse visual overrides for a Array or Map cell.'),
});

/** Array 单格默认配置，支持独立内容宽度 */
export const ArrayCellDefaultSchema = ArrayCellSchema.pick({ style: true, layout: true }).describe(
  'Shared Array cell style and layout defaults.',
);

/** 校验不换行的单轴格子布局，并补齐排列方向与相邻间距 */
export const ArrayLayoutSchema = strictObject({
  direction: zodEnum(ArrayDirection).default(ArrayDirection.Row).describe('Single-axis cell order without wrapping.'),
  gap: NonNegativeNumberSchema.default(2).describe('Distance between adjacent cells and the index strip.'),
}).describe('Array cell allocation and ordering.');

const ArrayBaseSchema = CompositeBaseSchema.extend({
  namespace: literal('standard').describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('array').describe('Composite type for the array presentation.'),
  ...ScopePropsSchema.shape,
  skeleton: ArraySkeletonSchema.optional().describe(
    'Schematic structure without real data; excludes other content inputs.',
  ),
  items: array(union([string(), ArrayCellSchema]))
    .optional()
    .describe('Cells in display order; a string supplies content and optionally an id. An empty array is valid.'),
  cellIdMode: zodEnum(ArrayCellIdMode)
    .default(ArrayCellIdMode.Explicit)
    .describe(
      'Cell identity: explicit ids only, items strings as ids, or direct zero-based ids derived from the Array id.',
    ),
  data: array(JsonValueSchema)
    .readonly()
    .optional()
    .describe('JSON array rendered recursively without inferred cell ids; mutually exclusive with items.'),
  label: NodeSchema.shape.label,
  index: union([boolean(), ArrayIndexOptionsSchema])
    .default(false)
    .describe('False hides indices; true or an object enables the index strip.'),
  layout: ArrayLayoutSchema.optional(),
  defaultCell: ArrayCellDefaultSchema.optional(),
});

const ArrayStructuredCellIdModeSchema = ArrayBaseSchema.shape.cellIdMode.unwrap().exclude(['String']);

/** 校验数组集合的显式格子、JSON 数据或骨架输入，并拒绝混用互斥来源 */
const arraySources = union([
  ArrayBaseSchema.required({ items: true })
    .extend({
      skeleton: never().optional().describe('Not accepted in this input branch.'),
      data: never().optional().describe('Not accepted in this input branch.'),
      dataExpand: never().optional().describe('Not accepted in this input branch.'),
    })
    .superRefine((node, context) => {
      const seen = new Set<string>();
      node.items.forEach((cell, index) => {
        if (
          typeof cell === 'string' &&
          node.cellIdMode === ArrayCellIdMode.String &&
          !NonBlankStringSchema.safeParse(cell).success
        ) {
          context.addIssue({
            code: 'custom',
            path: ['items', index],
            message: 'String used as cell id must contain a non-whitespace character.',
          });
          return;
        }

        const explicitId =
          typeof cell === 'string' ? (node.cellIdMode === ArrayCellIdMode.String ? cell : undefined) : cell.id;
        const ids = new Set<string>();
        if (node.cellIdMode === ArrayCellIdMode.Index) ids.add(`${node.id}-${index}`);
        if (explicitId !== undefined) ids.add(explicitId);

        for (const id of ids) {
          if (seen.has(id))
            context.addIssue({
              code: 'custom',
              path: typeof cell === 'string' ? ['items', index] : ['items', index, 'id'],
              message: `Duplicate cell id '${id}'.`,
            });

          seen.add(id);
        }
      });
    }),
  ArrayBaseSchema.required({ data: true }).extend({
    skeleton: never().optional().describe('Not accepted in this input branch.'),
    items: never().optional().describe('Not accepted in this input branch.'),
    dataExpand: DataExpandSchema,
    cellIdMode: ArrayStructuredCellIdModeSchema.default(
      ArrayStructuredCellIdModeSchema.parse(ArrayBaseSchema.shape.cellIdMode.parse(undefined)),
    ).describe(ArrayBaseSchema.shape.cellIdMode.description ?? ''),
  }),
  ArrayBaseSchema.required({ skeleton: true }).extend({
    cellIdMode: ArrayStructuredCellIdModeSchema.default(
      ArrayStructuredCellIdModeSchema.parse(ArrayBaseSchema.shape.cellIdMode.parse(undefined)),
    ).describe(ArrayBaseSchema.shape.cellIdMode.description ?? ''),
    items: never().optional().describe('Not accepted in this input branch.'),
    data: never().optional().describe('Not accepted in this input branch.'),
    dataExpand: never().optional().describe('Not accepted in this input branch.'),
  }),
]);

/** 已校验的索引身份一定有父 id；保留 union 的分支访问 */
type ArrayIdentity = { cellIdMode: 'index'; id: string } | { cellIdMode: 'string' | 'explicit' };
export const ArraySchema: typeof arraySources &
  ZodType<output<typeof arraySources> & ArrayIdentity, input<typeof arraySources>> = arraySources
  .refine(
    (node): node is typeof node & ArrayIdentity => node.cellIdMode !== ArrayCellIdMode.Index || node.id !== undefined,
    { path: ['id'], message: 'Index cell identity requires an Array id.' },
  )
  .superRefine((node, context) => {
    const count = node.items?.length ?? node.data?.length ?? node.skeleton?.count ?? node.skeleton?.labels?.length;
    if (typeof node.index === 'object' && node.index.labels !== undefined && node.index.labels.length !== count)
      context.addIssue({
        code: 'custom',
        path: ['index', 'labels'],
        message: 'Index labels must match the direct cell count.',
      });
  })
  .describe('One-dimensional presentation from items, JSON data, or a schematic skeleton.');

/** 启用索引带时的位置、自动起点或显式标号与文本外观 */
export type IRArrayIndexOptions = input<typeof ArrayIndexOptionsSchema>;

/** 索引文本的稀疏外观覆盖，不受单格样式影响 */
export type IRArrayIndexStyle = input<typeof ArrayIndexStyleSchema>;

/** Array 专属单格 Source，允许内容宽度模式 */
export type IRArrayCell = Omit<input<typeof ArrayCellSchema>, 'content'> & {
  /** 文字或唯一可绘制 child，支持已注册的第三方复合组件 */
  content?: string | IRChild;
};

/** 稀疏 Array Source，保留尚未合并的样式 */
export type IRArray = Omit<
  input<typeof ArraySchema>,
  keyof IRScopeProps | 'items' | 'data' | 'cellIdMode' | 'dataExpand' | 'skeleton'
> &
  IRScopeProps &
  (
    | { cellIdMode?: 'explicit' }
    | { cellIdMode: 'index'; id: string }
    | { cellIdMode: 'string'; items: Array<string | IRArrayCell> }
  ) &
  (
    | {
        /** 字符串默认只提供 content；cellIdMode 为 string 时也提供 id */ items: Array<string | IRArrayCell>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 递归展示 JSON 数组；index 模式为直属格生成 id */ data: NonNullable<input<typeof ArraySchema>['data']>;
        items?: never;
        skeleton?: never;
        /** 嵌套对象与数组的展开选择；true 全部展开，false 全部显示为文本，数组选择 map / array
         * @default true
         */
        dataExpand?: input<typeof ArraySchema>['dataExpand'];
      }
    | {
        /** 无真实数据的示意骨架，与 data 及显式结构互斥 */
        skeleton: NonNullable<input<typeof ArraySchema>['skeleton']>;
        items?: never;
        data?: never;
        dataExpand?: never;
      }
  );
