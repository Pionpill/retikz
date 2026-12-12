import { resolveBoxSpacing, mergeGraphicStyle, resolveGraphicOpacity } from '@retikz/core';

import type { IRCellStyle } from '../schema';
import {
  CellDefaultsSchema,
  CellLayoutDefaultsSchema,
  KeyCellDefaultsSchema,
  NestedCollectionCellDefaultsSchema,
  NestedCollectionCellLayoutDefaultsSchema,
} from '../schema';
import type { CanonicalCell, CellResolveContext, CellResolveSource } from './types';

/**
 * 按从低到高的优先级顺序合并多个稀疏单元格样式
 * @description 仅使用后续样式中已定义的字段覆盖前序配置；`font` 采用逐字段合并以保留前层继承的字体属性，基础图形与不透明度由 `mergeGraphicStyle` 合并
 * @param styles 按优先级从低到高排列的单元格样式列表
 * @returns 合并后的稀疏单元格样式
 */
const mergeStyle = (styles: Array<IRCellStyle | undefined>): IRCellStyle => {
  const result: IRCellStyle = mergeGraphicStyle(...styles);

  for (const style of styles) {
    if (style === undefined) continue;

    for (const key of Object.keys(style) as Array<keyof IRCellStyle>) {
      const value = style[key];
      if (value === undefined || key === 'font' || key === 'opacity') continue;
      Object.assign(result, { [key]: value });
    }

    if (style.font !== undefined) {
      result.font = { ...result.font };

      for (const key of Object.keys(style.font) as Array<keyof NonNullable<IRCellStyle['font']>>) {
        const value = style.font[key];
        if (value !== undefined) Object.assign(result.font, { [key]: value });
      }
    }
  }

  return result;
};

/**
 * 将单个单元格输入与继承上下文及默认规则合并为规范化单元格
 * @description 样式与布局按单元格自身配置、角色配置、集合整体配置、基础默认值的优先级逐层回退。
 * 当单元格内容为嵌套的标准集合组件时，默认填充改为 `'none'`、默认内边距改为 `0`；
 * 当单元格设置了固定数值宽度或高度且未显式指定溢出策略时，默认溢出策略切换为 `'clip'`。
 * 字符串内容会展开为无边框、无填充的文本节点
 * @param source 单元格的纯文本缩写或结构化输入
 * @param context 集合整体配置、角色覆盖配置与源码路径等解析上下文
 * @returns 已补齐默认值、可直接用于测量与排布的规范化单元格
 */
export const resolveCell = (source: string | CellResolveSource, context: CellResolveContext): CanonicalCell => {
  const { overallStyle, overallLayout, roleStyle, roleLayout, isKey = false } = context;
  const cell = typeof source === 'string' ? { content: source } : source;
  const content = cell.content;
  const nestedCollection =
    content !== undefined &&
    typeof content !== 'string' &&
    'namespace' in content &&
    content.namespace === 'standard' &&
    (content.type === 'array' ||
      content.type === 'map' ||
      content.type === 'matrix' ||
      content.type === 'chain' ||
      content.type === 'stack' ||
      content.type === 'queue' ||
      content.type === 'tree');
  const defaultVisual = nestedCollection ? NestedCollectionCellDefaultsSchema : CellDefaultsSchema;
  const layoutDefaults = nestedCollection ? NestedCollectionCellLayoutDefaultsSchema : CellLayoutDefaultsSchema;
  const style = mergeStyle([overallStyle, roleStyle, cell.style]);
  const width = cell.layout?.width ?? roleLayout?.width ?? overallLayout?.width;
  const height = cell.layout?.height ?? roleLayout?.height ?? overallLayout?.height;
  const fixed = typeof width === 'number' || typeof height === 'number';

  return {
    ...cell,
    ...(typeof content === 'object' && context.contentPath !== undefined ? { contentPath: context.contentPath } : {}),
    content:
      typeof cell.content === 'string'
        ? {
            type: 'node',
            position: [0, 0],
            text: cell.content,
            style: { fill: 'none', stroke: 'none' },
            layout: { padding: 0, margin: 0 },
          }
        : cell.content,
    style: {
      ...style,
      fill: style.fill ?? defaultVisual.shape.fill.parse(undefined),
      stroke: style.stroke ?? CellDefaultsSchema.shape.stroke.parse(undefined),
      cornerRadius: style.cornerRadius ?? CellDefaultsSchema.shape.cornerRadius.parse(undefined),
      opacity: {
        ...(typeof style.opacity === 'number' ? { overall: style.opacity } : style.opacity),
        fill:
          resolveGraphicOpacity(style.opacity).fillOpacity ??
          resolveGraphicOpacity((isKey ? KeyCellDefaultsSchema : CellDefaultsSchema).shape.opacity.parse(undefined))
            .fillOpacity!,
      },
    },
    layout: {
      ...(width === undefined ? {} : { width }),
      ...(height === undefined ? {} : { height }),
      padding: resolveBoxSpacing(
        cell.layout?.padding ??
          roleLayout?.padding ??
          overallLayout?.padding ??
          layoutDefaults.shape.padding.parse(undefined),
        0,
      ),
      overflow:
        cell.layout?.overflow ??
        roleLayout?.overflow ??
        overallLayout?.overflow ??
        (fixed ? 'clip' : CellLayoutDefaultsSchema.shape.overflow.parse(undefined)),
    },
  };
};
