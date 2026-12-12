import type { IRNode } from '@retikz/core';
import { mergeDefinedProperties } from '@retikz/foundation';

import type { BlockOptions, BlockTextOptions } from './schema';

/** Block 各结构区域（外壳、头部、内容区、底部与分区）的默认内边距、间距、对齐方式及外框样式 */
export const BLOCK_STRUCTURE_DEFAULTS = {
  block: {
    padding: 0,
    gap: 0,
    justifyContent: 'start',
    alignItems: 'stretch',
    cornerRadius: 8,
    border: { stroke: 'currentColor', opacity: { stroke: 0.2 }, strokeWidth: 1 },
  },
  header: {
    padding: { top: 12, right: 12, bottom: 6, left: 12 },
    gap: 8,
    justifyContent: 'start',
    alignItems: 'start',
  },
  content: {
    padding: { top: 6, right: 12, bottom: 12, left: 12 },
    gap: 8,
    justifyContent: 'start',
    alignItems: 'stretch',
  },
  footer: { padding: 12, gap: 8, justifyContent: 'end', alignItems: 'center' },
  section: { padding: 0, gap: 4, justifyContent: 'start', alignItems: 'stretch' },
} satisfies Record<string, Omit<BlockOptions, 'children'>>;

/** `blockHeader` 中间纵向内容堆叠区（如标题与说明之间）的默认间距（像素） */
export const BLOCK_HEADER_CONTENT_GAP = 4;

/** Block 内常规文本节点（辅助说明、普通字段等）共用的默认布局配置，清空内外边距并起始端对齐 */
export const BLOCK_TEXT_LAYOUT = {
  padding: 0,
  margin: 0,
  minimumSize: 0,
  textAlign: 'start',
} satisfies IRNode['layout'];

/** Block 内单行截断文本节点（主标题与双列字段单元格）共用的默认布局配置，启用不换行与单行省略号截断 */
export const BLOCK_ELLIPSIS_TEXT_LAYOUT = {
  ...BLOCK_TEXT_LAYOUT,
  textWrap: 'nowrap',
  textOverflow: { mode: 'ellipsis', maxLines: 1 },
} satisfies IRNode['layout'];

/** 主标题与辅助说明的默认视觉样式，允许按字段粒度局部覆盖字体等属性 */
const BLOCK_TEXT_STYLES = {
  title: { fill: 'none', stroke: 'none', font: { size: 14, weight: 600 } },
  description: { fill: 'none', stroke: 'none', opacity: 0.7, font: { size: 'xs' } },
} satisfies Record<string, NonNullable<IRNode['style']>>;

/**
 * 将 Block 文本配置与角色默认样式、默认布局按字段粒度合并为 Core `IRNode`
 * @description 当调用方显式将 `layout.textWrap` 设为 `'wrap'` 且未指定 `textOverflow` 时，自动切回不带单行省略的 `BLOCK_TEXT_LAYOUT` 以允许正常折行
 * @param options 调用方传入的文本节点配置
 * @param defaults 该文本角色对应的默认样式
 * @param layoutDefaults 该文本角色对应的默认布局配置，默认为 `BLOCK_TEXT_LAYOUT`
 * @returns 合并完成后的 Core `IRNode` 文本节点
 */
export const composeText = (
  options: BlockTextOptions,
  defaults: NonNullable<IRNode['style']>,
  layoutDefaults: NonNullable<IRNode['layout']> = BLOCK_TEXT_LAYOUT,
): IRNode => {
  // 调用方显式切回自动折行且未指定溢出策略时，不再沿用默认的单行省略截断
  const effectiveLayoutDefaults =
    options.layout?.textWrap === 'wrap' && options.layout.textOverflow === undefined
      ? BLOCK_TEXT_LAYOUT
      : layoutDefaults;
  return {
    ...mergeDefinedProperties([options]),
    type: 'node',
    style: {
      ...mergeDefinedProperties([defaults, options.style]),
      font: mergeDefinedProperties([defaults.font, options.style?.font]),
    },
    layout: mergeDefinedProperties<NonNullable<IRNode['layout']>>([effectiveLayoutDefaults, options.layout]),
  };
};

/**
 * 将主标题配置合并为 Core `IRNode`，默认使用 14px、字重 600、起始端对齐且单行省略的样式与布局
 * @param options 主标题文本配置
 * @returns 合并完成后的主标题 `IRNode`
 */
export const composeBlockTitle = (options: BlockTextOptions): IRNode =>
  composeText(options, BLOCK_TEXT_STYLES.title, BLOCK_ELLIPSIS_TEXT_LAYOUT);

/**
 * 将辅助说明配置合并为 Core `IRNode`，默认使用 `xs` 字号、0.7 透明度、起始端对齐且支持换行的样式与布局
 * @param options 辅助说明文本配置
 * @returns 合并完成后的辅助说明 `IRNode`
 */
export const composeBlockDescription = (options: BlockTextOptions): IRNode =>
  composeText(options, BLOCK_TEXT_STYLES.description, BLOCK_TEXT_LAYOUT);
