import type { IRNode } from '@retikz/core';
import type { WithRequiredProperties } from '@retikz/foundation';
import { mergeDefinedProperties } from '@retikz/foundation';

import type { BlockOptions } from './builders';

/** 普通 Core Node 的文字角色配置，必须提供交给 Core 测量与编译的 text。 */
export type BlockTextOptions = WithRequiredProperties<Omit<IRNode, 'type'>, 'text'>;

/** 结构框架自身的组合默认；下层 schema 的默认仍归原 owner */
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

/** Header 主体纵向间距的单一默认 */
export const BLOCK_HEADER_CONTENT_GAP = 4;

/** 文字角色共用的普通 Node 布局默认 */
export const BLOCK_TEXT_LAYOUT = {
  padding: 0,
  margin: 0,
  minimumSize: 0,
  textAlign: 'start',
} satisfies IRNode['layout'];

/** 单行省略文字角色的普通 Node 布局默认 */
export const BLOCK_ELLIPSIS_TEXT_LAYOUT = {
  ...BLOCK_TEXT_LAYOUT,
  textWrap: 'nowrap',
  textOverflow: { mode: 'ellipsis', maxLines: 1 },
} satisfies IRNode['layout'];

/** 标题与说明的组合视觉默认，字体允许逐字段覆盖 */
const BLOCK_TEXT_STYLES = {
  title: { fill: 'none', stroke: 'none', font: { size: 14, weight: 600 } },
  description: { fill: 'none', stroke: 'none', opacity: 0.7, font: { size: 'xs' } },
} satisfies Record<string, NonNullable<IRNode['style']>>;

/** 在原 Core 字段粒度合并角色默认，不持久化独立文字模型 */
export const composeText = (
  options: BlockTextOptions,
  defaults: NonNullable<IRNode['style']>,
  layoutDefaults: NonNullable<IRNode['layout']> = BLOCK_TEXT_LAYOUT,
): IRNode => {
  // 作者显式切回自动折行且未指定溢出策略时，不沿用角色默认的单行省略。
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

/** 以普通 Node 提供 14px/600、首部对齐且单行省略的标题角色 */
export const composeBlockTitle = (options: BlockTextOptions): IRNode =>
  composeText(options, BLOCK_TEXT_STYLES.title, BLOCK_ELLIPSIS_TEXT_LAYOUT);

/** 以普通 Node 提供 xs、0.7 opacity 且首部对齐换行的说明角色 */
export const composeBlockDescription = (options: BlockTextOptions): IRNode =>
  composeText(options, BLOCK_TEXT_STYLES.description, BLOCK_TEXT_LAYOUT);
