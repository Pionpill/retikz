import type { IRChild, IRNode } from '@retikz/core';
import type { IRFlexLayout, IRFlexLayoutItem } from '@retikz/layout/compose';

import type { InputSurfaceConfig } from '../presentation';
import { BLOCK_HEADER_CONTENT_GAP, BLOCK_STRUCTURE_DEFAULTS, BLOCK_TEXT_LAYOUT } from './_structure/defaults';
import { mergeBlockProperties } from './_structure/properties';
import { composeBlockTitle, composeBlockDescription } from './_structure/text';
import type { BlockTextOptions } from './_structure/types';
import { blockAffixAppearance, DEFAULT_BLOCK_COLOR } from './theme';

type SurfaceOptions = Omit<InputSurfaceConfig, 'type' | 'namespace' | 'child'>;
type FlexOptions = Omit<IRFlexLayout, 'type' | 'namespace' | 'children'>;
type FlexItem<TChild> = Omit<IRFlexLayoutItem, 'child'> & { child: TChild };

/** 同一组合在 IR 与宿主 authoring 中使用各自已有的构件。 */
export interface BlockHost<TChild, TResult extends TChild = TChild> {
  blockSurface: (options: SurfaceOptions & { child: TChild; color: string }) => TResult;
  surface: (options: SurfaceOptions & { child: TChild }) => TResult;
  flex: (options: FlexOptions & { children: Array<FlexItem<TChild>> }) => TResult;
  node: (node: IRNode) => TResult;
}
export type BlockRegionOptions<TChild = IRChild> = SurfaceOptions &
  Pick<FlexOptions, 'size' | 'gap' | 'justifyContent' | 'alignItems'> & { children?: Array<TChild> };
export type BlockOptions<TChild = IRChild> = BlockRegionOptions<TChild> & { color?: string };
export type BlockHeaderOptions<TChild = IRChild> = BlockRegionOptions<TChild> & {
  prefix?: TChild;
  suffix?: TChild;
  contentGap?: FlexOptions['gap'];
};
export type BlockSectionOptions<TChild = IRChild> = BlockRegionOptions<TChild> & {
  title?: string;
  summary?: string | TChild;
};
export type BlockFieldOptions<TChild = IRChild> = Omit<BlockRegionOptions<TChild>, 'children'> & {
  label?: string;
  value: string | TChild;
  labelWidth?: number;
  valueWidth?: number;
};

/** 共用组合策略，只向宿主请求 Surface、Flex 和 Node，不自行测量或注册目标。 */
export function createBlockBuilders<TChild, TResult extends TChild = TChild>(host: BlockHost<TChild, TResult>) {
  const itemsOf = (children: Array<TChild>): Array<FlexItem<TChild>> =>
    children.map(child => ({ kind: 'flex', child }));
  const plainText = (
    text: string,
    maxTextWidth?: number,
    style?: Pick<NonNullable<IRNode['style']>, 'font' | 'textColor'>,
  ) =>
    host.node({
      type: 'node',
      text,
      layout: { ...BLOCK_TEXT_LAYOUT, textAlign: 'start', ...(maxTextWidth === undefined ? {} : { maxTextWidth }) },
      style: { fill: 'none', stroke: 'none', ...style },
    });
  const region = (
    role: keyof typeof BLOCK_STRUCTURE_DEFAULTS,
    options: BlockRegionOptions<TChild>,
    direction: FlexOptions['direction'],
    items?: Array<FlexItem<TChild>>,
    color?: string,
  ) => {
    const { children = [], size, gap, justifyContent, alignItems, ...appearance } = options;
    const defaults = BLOCK_STRUCTURE_DEFAULTS[role];
    const { gap: defaultGap, justifyContent: distribution, alignItems: alignment, ...visual } = defaults;
    const child = host.flex({
      direction,
      gap: gap ?? defaultGap,
      justifyContent: justifyContent ?? distribution,
      alignItems: alignItems ?? alignment,
      children: items ?? itemsOf(children),
    });
    const props = { ...mergeBlockProperties<SurfaceOptions>(visual, appearance), child };
    const surface = color === undefined ? host.surface(props) : host.blockSurface({ ...props, color });
    return size === undefined
      ? surface
      : host.flex({ direction: 'column', size, children: [{ kind: 'flex', grow: 1, child: surface }] });
  };
  const blockTitle = (options: BlockTextOptions) => host.node(composeBlockTitle(options));
  const blockDescription = (options: BlockTextOptions) => host.node(composeBlockDescription(options));
  const headerRow = ({
    prefix,
    suffix,
    children = [],
    contentGap = BLOCK_HEADER_CONTENT_GAP,
    ...options
  }: BlockHeaderOptions<TChild> = {}) => {
    const items: Array<FlexItem<TChild>> = [];
    if (prefix !== undefined) items.push({ kind: 'flex', shrink: 0, child: prefix });
    if (children.length)
      items.push({
        kind: 'flex',
        grow: 1,
        child: host.flex({ direction: 'column', gap: contentGap, children: itemsOf(children) }),
      });
    if (suffix !== undefined) items.push({ kind: 'flex', shrink: 0, child: suffix });
    return region('header', options, 'row', items);
  };
  const affix = (child: TChild) =>
    host.surface({
      ...blockAffixAppearance(DEFAULT_BLOCK_COLOR),
      meta: { blockHeaderAffix: true },
      child,
    });
  const blockHeader = ({ prefix, suffix, ...options }: BlockHeaderOptions<TChild> = {}) =>
    headerRow({
      ...options,
      prefix: prefix == null ? undefined : affix(prefix),
      suffix: suffix == null ? undefined : affix(suffix),
    });
  const blockSection = ({ title, summary, children = [], ...options }: BlockSectionOptions<TChild> = {}) => {
    if (title === undefined && summary === undefined) return region('section', { ...options, children }, 'column');
    const heading = headerRow({
      alignItems: 'center',
      padding: 0,
      children: title === undefined ? [] : [plainText(title, undefined, { font: { size: 14 }, textColor: 'gray' })],
      suffix: typeof summary === 'string' ? plainText(summary) : summary,
    });
    return region(
      'section',
      {
        padding: 8,
        cornerRadius: 5,
        background: { fill: 'currentColor', opacity: { fill: 0.04 } },
        ...options,
        children: [heading, ...children],
      },
      'column',
    );
  };
  const preset =
    (title: string) =>
    (options: BlockSectionOptions<TChild> = {}) =>
      blockSection({ ...options, title: options.title ?? title });
  const blockField = ({
    label,
    value,
    labelWidth = 112,
    valueWidth = label === undefined ? undefined : 144,
    ...options
  }: BlockFieldOptions<TChild>) => {
    const items: Array<FlexItem<TChild>> = [];
    if (label !== undefined)
      items.push({
        kind: 'flex',
        basis: labelWidth,
        shrink: 0,
        child: plainText(label, labelWidth, { font: { size: 14 }, textColor: 'gray' }),
      });
    items.push({
      kind: 'flex',
      grow: 1,
      child: typeof value === 'string' ? plainText(value, valueWidth, { font: { size: 14 } }) : value,
    });
    return region('section', { gap: 8, alignItems: 'start', ...options }, 'row', items);
  };
  return {
    block: ({ color = DEFAULT_BLOCK_COLOR, ...options }: BlockOptions<TChild> = {}) =>
      region('block', options, 'column', undefined, color),
    blockHeader,
    blockContent: (options: BlockRegionOptions<TChild> = {}) => region('content', options, 'column'),
    blockFooter: (options: BlockRegionOptions<TChild> = {}) => region('footer', options, 'row'),
    blockTitle,
    blockDescription,
    blockSection,
    blockField,
    blockInputSection: preset('Input'),
    blockOutputSection: preset('Output'),
    blockLogicSection: preset('Logic'),
    blockConstructorSection: preset('Constructor'),
    blockMethodSection: preset('Method'),
    blockPropertySection: preset('Property'),
  };
}
