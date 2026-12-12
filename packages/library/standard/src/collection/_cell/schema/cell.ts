import {
  ChildSchema,
  GraphicColorSchema,
  GraphicOpacitySchema,
  GraphicFillSchema,
  PathStrokeSchema,
  TextVisualSchema,
  ScopePropsSchema,
} from '@retikz/core';
import type { IRChild } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { literal, strictObject, string, union } from 'zod';
import type { input } from 'zod';

import { SurfaceSchema } from '../../../presentation/surface';

/** 校验单个单元格的稀疏视觉样式覆写（含颜色、不透明度、边框描边、填充、文本外观与圆角半径），未提供字段留待集合配置或默认值补齐 */
export const CellStyleSchema = strictObject({
  ...GraphicColorSchema.shape,
  ...GraphicOpacitySchema.shape,
  ...PathStrokeSchema.shape,
  ...GraphicFillSchema.shape,
  ...TextVisualSchema.shape,
  cornerRadius: SurfaceSchema.shape.cornerRadius.unwrap().optional(),
}).describe('Sparse visual overrides for a collection cell.');

/** 校验单个单元格的稀疏尺寸、内边距与溢出策略配置，未提供字段留待集合配置或默认值补齐 */
export const CellLayoutSchema = strictObject({
  width: union([NonNegativeNumberSchema, literal('auto')])
    .optional()
    .describe('Fixed cell border-box width; auto uses the structure natural sizing.'),
  height: union([NonNegativeNumberSchema, literal('auto')])
    .optional()
    .describe('Fixed cell border-box height; auto uses the structure natural sizing.'),
  padding: SurfaceSchema.shape.padding.unwrap().optional(),
  overflow: SurfaceSchema.shape.overflow.unwrap().optional(),
}).describe('Sparse cell dimensions, padding and overflow overrides.');

/** 校验集合中单个单元格的声明结构，支持可选引用标识、纯文本或单个绘图子项及样式布局覆写；省略内容时保留空格 */
export const CellSchema = strictObject({
  id: ScopePropsSchema.shape.id,
  content: union([string(), ChildSchema])
    .optional()
    .describe('Optional text or one drawable child; omitted content leaves an empty cell.'),
  style: CellStyleSchema.optional(),
  layout: CellLayoutSchema.optional(),
}).describe('A drawable cell with optional allocation identity.');

/** 校验集合级共享的默认单元格样式与布局配置，单格自身显式配置的字段优先级更高 */
export const CellDefaultSchema = CellSchema.pick({ style: true, layout: true }).describe(
  'Sparse shared cell style and layout defaults; explicit cell fields take precedence.',
);

/**
 * 校验并补齐普通单元格在继承合并后的基础视觉默认值
 * @description 默认填充为 `'gray'`、填充不透明度为 `0.14`、描边为 `'none'`、圆角半径为 `0`
 */
export const CellDefaultsSchema = CellStyleSchema.extend({
  fill: CellStyleSchema.shape.fill.default('gray'),
  opacity: CellStyleSchema.shape.opacity.default({ fill: 0.14 }),
  stroke: CellStyleSchema.shape.stroke.default('none'),
  cornerRadius: CellStyleSchema.shape.cornerRadius.default(0),
}).describe('Resolved base cell visual defaults.');

/** 为 Map 键单元格提供基础视觉默认值，在 `CellDefaultsSchema` 基础上将默认填充不透明度提高为 `0.4` 以区分键与值区域 */
export const KeyCellDefaultsSchema = CellDefaultsSchema.extend({
  opacity: CellDefaultsSchema.shape.opacity.default({ fill: 0.4 }),
});

/**
 * 校验并补齐普通单元格在继承合并后的基础布局默认值
 * @description 默认内边距为 `8`、默认溢出策略为 `'visible'`
 */
export const CellLayoutDefaultsSchema = CellLayoutSchema.extend({
  padding: CellLayoutSchema.shape.padding.default(8),
  overflow: CellLayoutSchema.shape.overflow.default('visible'),
}).describe('Base cell layout defaults applied after inheritance.');

/** 为承载嵌套集合的外层单元格提供基础视觉默认值，将默认填充设为 `'none'` 以避免背景叠加 */
export const NestedCollectionCellDefaultsSchema = CellDefaultsSchema.extend({
  fill: CellStyleSchema.shape.fill.default('none'),
});

/** 为承载嵌套集合的外层单元格提供基础布局默认值，将默认内边距设为 `0`，由嵌套集合自行控制留白 */
export const NestedCollectionCellLayoutDefaultsSchema = CellLayoutDefaultsSchema.extend({
  padding: CellLayoutSchema.shape.padding.default(0),
});

/** 集合单元格的输入结构，支持在 `content` 中传入纯文本或单个绘图子项，供数组、映射等集合组件共用 */
export type IRCell = Omit<input<typeof CellSchema>, 'content'> & {
  /** 单元格内的纯文本或单个绘图子项；省略时保留空格 */
  content?: string | IRChild;
};

/** 集合单元格稀疏视觉样式的输入类型 */
export type IRCellStyle = input<typeof CellStyleSchema>;

/** 集合单元格稀疏布局配置的输入类型 */
export type IRCellLayout = input<typeof CellLayoutSchema>;
