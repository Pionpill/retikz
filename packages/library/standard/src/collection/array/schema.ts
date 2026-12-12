import { CompositeBaseSchema, NodeSchema, ScopePropsSchema } from '@retikz/core';
import type { IRChild, IRScopeProps } from '@retikz/core';
import { JsonValueSchema, NonBlankStringSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, boolean, enum as zodEnum, literal, never, strictObject, string, union } from 'zod';
import type { ZodType, input, output } from 'zod';

import { DataExpandSchema } from '../_cell/data';
import { CellSchema, CellStyleSchema, CellLayoutSchema, LinearCellSkeletonSchema } from '../_cell/schema';
import { CollectionIndexOptionsSchema, CollectionIndexStyleSchema } from '../_index';

/** 数组单元格的主轴排列方向枚举，支持按行水平排列或按列垂直排列 */
export const ArrayDirection = { Row: 'row', Column: 'column' } as const;

/** 数组外置索引带相对于单元格排列轴的放置位置枚举；行排列时对应上方或下方，列排列时对应左侧或右侧 */
export const ArrayIndexPosition = { Before: 'before', After: 'after' } as const;

/** 数组直属单元格的标识生成模式枚举，分别对应仅用显式标识、将字符串项兼作标识，以及按父数组标识与零基下标自动派生 */
export const ArrayCellIdMode = { Explicit: 'explicit', String: 'string', Index: 'index' } as const;

export type ArrayCellIdMode = ValueOf<typeof ArrayCellIdMode>;

export type ArrayDirection = ValueOf<typeof ArrayDirection>;

export type ArrayIndexPosition = ValueOf<typeof ArrayIndexPosition>;

/** 数组外置索引文本的样式 schema，复用集合通用索引文本样式约束且不继承单元格样式 */
export const ArrayIndexStyleSchema = CollectionIndexStyleSchema;

/** 数组外置索引带的配置 schema，校验显示位置、文本样式，以及互斥的自动起始编号或显式标签数组 */
export const ArrayIndexOptionsSchema = CollectionIndexOptionsSchema;

/** 数组示意骨架的校验 schema，允许指定空单元格数量或按顺序提供纯文本标签 */
export const ArraySkeletonSchema = LinearCellSkeletonSchema;

/** 数组单元格的布局配置 schema，在通用单元格布局基础上额外支持按当前格内容自适应宽度的 `'content'` 模式 */
export const ArrayCellLayoutSchema = CellLayoutSchema.extend({
  width: union([CellLayoutSchema.shape.width.unwrap(), literal('content')])
    .optional()
    .describe('Fixed border-box width, shared maximum auto width, or this cell content width plus padding.'),
});

/** 数组单个单元格的校验 schema，使用支持 `'content'` 宽度模式的数组单元格布局配置 */
export const ArrayCellSchema = CellSchema.extend({
  layout: ArrayCellLayoutSchema.optional().describe('Sparse cell dimensions, padding and overflow overrides.'),
  style: CellStyleSchema.optional().describe('Sparse visual overrides for a Array or Map cell.'),
});

/** 数组全局默认单元格配置的校验 schema，用于为所有单元格统一提供默认样式与布局 */
export const ArrayCellDefaultSchema = ArrayCellSchema.pick({ style: true, layout: true }).describe(
  'Shared Array cell style and layout defaults.',
);

/** 数组单轴布局配置的校验 schema，定义不换行的排列方向（默认 `ArrayDirection.Row`）以及相邻单元格与索引带之间的净间距（默认 `2`） */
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

/** 数组三种互斥内容入口（`items`、`data`、`skeleton`）的联合校验 schema，并校验单元格标识唯一性与非空字符串规则 */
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

/** 当 `cellIdMode` 为 `'index'` 时收窄要求父级数组必须提供 `id` 的辅助交叉类型 */
type ArrayIdentity = { cellIdMode: 'index'; id: string } | { cellIdMode: 'string' | 'explicit' };

/**
 * 数组复合组件完整 IR 的校验 schema
 * @description 支持 `items`、`data` 与 `skeleton` 三种互斥的内容入口，并额外校验：当 `cellIdMode` 为 `'index'` 时必须提供数组 `id`；当启用显式 `index.labels` 时，标签数量必须与直属单元格总数一致
 */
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

/** 启用数组外置索引带时的配置类型，包含放置位置、文本样式及自动编号或显式标签设置 */
export type IRArrayIndexOptions = input<typeof ArrayIndexOptionsSchema>;

/** 数组外置索引文本的样式覆盖类型，仅作用于索引文本而不受单元格样式影响 */
export type IRArrayIndexStyle = input<typeof ArrayIndexStyleSchema>;

/** 数组单个单元格的输入声明类型，支持固定宽度、共享最大宽度或 `'content'` 独立内容宽度模式 */
export type IRArrayCell = Omit<input<typeof ArrayCellSchema>, 'content'> & {
  /** 单元格内展示的纯文本或单个可绘制子节点，支持内置图元与已注册的复合组件 */
  content?: string | IRChild;
};

/** 数组复合组件的输入 IR 类型，支持通过 `items`、`data` 或 `skeleton` 三种互斥方式声明一维单元格序列 */
export type IRArray = Omit<
  input<typeof ArraySchema>,
  keyof IRScopeProps | 'items' | 'data' | 'cellIdMode' | 'dataExpand' | 'skeleton'
> &
  IRScopeProps &
  (
    | {
        /**
         * 直属单元格的标识来源模式，仅保留单元格上显式声明的 `id`
         * @default ArrayCellIdMode.Explicit
         */
        cellIdMode?: 'explicit';
      }
    | {
        /** 按父数组 `id` 与零基下标自动派生直属单元格标识，要求同时提供非空 `id` */
        cellIdMode: 'index';
        /** 父级数组标识，用于拼接 `${id}-${index}` 形式的直属单元格标识 */
        id: string;
      }
    | {
        /** 将 `items` 中的非空字符串项同时用作单元格内容与单元格标识，仅在 `items` 入口下可用 */
        cellIdMode: 'string';
        /** 显式声明的单元格序列；其中的字符串项必须包含非空白字符 */
        items: Array<string | IRArrayCell>;
      }
  ) &
  (
    | {
        /** 显式单元格序列，与 `data`、`skeleton` 互斥；字符串项默认仅提供文本内容，当 `cellIdMode` 为 `'string'` 时也兼作单元格标识 */
        items: Array<string | IRArrayCell>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 待按顺序展示的 JSON 数组，与 `items`、`skeleton` 互斥；当 `cellIdMode` 为 `'index'` 时会为直属单元格生成下标标识 */
        data: NonNullable<input<typeof ArraySchema>['data']>;
        items?: never;
        skeleton?: never;
        /**
         * 嵌套非空 JSON 对象与数组的展开策略；设为 `true` 时全部递归展开，设为 `false` 时全部渲染为纯文本，也可传入组件名数组选择仅展开 `'map'` 或 `'array'`
         * @default true
         */
        dataExpand?: input<typeof ArraySchema>['dataExpand'];
      }
    | {
        /** 不含真实数据的数组示意骨架，与 `items`、`data` 互斥 */
        skeleton: NonNullable<input<typeof ArraySchema>['skeleton']>;
        items?: never;
        data?: never;
        dataExpand?: never;
      }
  );
