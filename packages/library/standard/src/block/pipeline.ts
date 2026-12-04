import type {
  LayoutChildResult,
  IRPosition,
  CompositeCompileContext,
  CompositeCompileResult,
  CompositeSlotTransfer,
  IRChild,
  IRNode,
} from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName, resolveBoxSpacing } from '@retikz/core';
import { mergeDefinedProperties } from '@retikz/foundation';
import type { PropertyPath } from '@retikz/foundation';
import { createGridLayout } from '@retikz/layout';
import { requiredLayoutProbe } from '@retikz/layout/compose';
import type { IRFlexLayout, IRFlexLayoutItem } from '@retikz/layout/compose';

import { createSurface } from '../presentation';
import type { InputSurfaceConfig, IRSurface } from '../presentation';
import { compileSurfaceContent } from '../presentation/surface/pipeline';
import type {
  BlockPart,
  IRBlock,
  BlockRegionOptions,
  BlockFieldOptions,
  BlockHeaderOptions,
  BlockSectionOptions,
} from './builders';
import { BlockPartSchema, isBlockPart } from './schema';
import { mapBlockChildren } from './slots';
import {
  BLOCK_HEADER_CONTENT_GAP,
  BLOCK_STRUCTURE_DEFAULTS,
  BLOCK_TEXT_LAYOUT,
  composeText,
  composeBlockTitle,
  composeBlockDescription,
} from './structure';
import type { BlockTextOptions } from './structure';
import { blockAffixAppearance, DEFAULT_BLOCK_COLOR } from './theme';

type SurfaceOptions = Omit<InputSurfaceConfig, 'type' | 'namespace' | 'child'>;
type FlexOptions = Omit<IRFlexLayout, 'type' | 'namespace' | 'children'>;
type FlexItem<TChild> = Omit<IRFlexLayoutItem, 'child'> & { child: TChild };
/** 生成的布局树及作者子项在其中的位置，用于重放第三方组件的运行时输入。 */
type Lowered = { node: IRChild; slots: Array<CompositeSlotTransfer> };
const nested = (child: Lowered, path: PropertyPath) =>
  child.slots.map(({ from, to }) => ({ from, to: [...path, ...to] }));
const host = {
  node: (node: IRNode): Lowered => ({ node, slots: [] }),
  surface: ({ child, ...props }: SurfaceOptions & { child: Lowered }): Lowered => ({
    node: createSurface({ ...props, namespace: 'standard', type: 'surface', child: child.node }),
    slots: nested(child, ['child']),
  }),
  flex: ({ children, ...props }: FlexOptions & { children: Array<FlexItem<Lowered>> }): Lowered => ({
    node: {
      ...props,
      namespace: 'layout',
      type: 'flexLayout',
      children: children.map(({ child, ...item }) => ({ ...item, child: child.node })),
    },
    slots: children.flatMap(({ child }, i) => nested(child, ['children', i, 'child'])),
  }),
};

const itemsOf = (children: Array<Lowered>): Array<FlexItem<Lowered>> =>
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
  options: BlockRegionOptions<Lowered>,
  direction: FlexOptions['direction'],
  items?: Array<FlexItem<Lowered>>,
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
  return wrapRegion(mergeDefinedProperties<SurfaceOptions>([visual, appearance]), size, child);
};
const wrapRegion = (appearance: SurfaceOptions, size: FlexOptions['size'], child: Lowered) => {
  const surface = host.surface({ ...appearance, child });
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
}: BlockHeaderOptions<Lowered> = {}) => {
  const items: Array<FlexItem<Lowered>> = [];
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
const affix = (child: Lowered, color: string) =>
  host.surface({
    ...blockAffixAppearance(color),
    child,
  });
const blockHeader = ({ prefix, suffix, ...options }: BlockHeaderOptions<Lowered>, color: string) =>
  headerRow({
    ...options,
    prefix: prefix == null ? undefined : affix(prefix, color),
    suffix: suffix == null ? undefined : affix(suffix, color),
  });
const sectionPadding = (section: Pick<BlockSectionOptions<unknown>, 'padding' | 'title' | 'summary'>) =>
  section.padding ??
  (section.title !== undefined || section.summary !== undefined ? 8 : BLOCK_STRUCTURE_DEFAULTS.section.padding);
const blockSection = ({
  title,
  summary,
  children = [],
  columnRatio: _ratio,
  ...options
}: BlockSectionOptions<Lowered> = {}) => {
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
      padding: sectionPadding({ ...options, title, summary }),
      cornerRadius: 5,
      background: { fill: 'currentColor', opacity: { fill: 0.04 } },
      ...options,
      children: [heading, ...children],
    },
    'column',
  );
};
function compileField(options: BlockFieldOptions, context: CompositeCompileContext): CompositeCompileResult {
  const { size, ...row } = options;
  if (size !== undefined) {
    const child: Lowered = { node: { namespace: 'standard', type: 'blockField', ...row }, slots: [] };
    const wrapper = host.flex({ direction: 'column', size, children: [{ kind: 'flex', grow: 1, child }] });
    const result = requiredLayoutProbe(context, wrapper.node, context.proposal);
    return { allocationBounds: result.allocationBounds, children: [context.replay(result)] };
  }
  const {
    label,
    value,
    anchorOutset,
    columnRatio = [1, 1],
    gap = 8,
    justifyContent,
    alignItems = 'start',
    ...appearance
  } = row;
  function cell(input: string | BlockTextOptions, isLabel: boolean) {
    const textOptions = typeof input === 'string' ? { text: input } : input;
    return composeText(
      { ...textOptions, layout: { textAlign: 'start', ...textOptions.layout } },
      {
        fill: 'none',
        stroke: 'none',
        font: { size: 14 },
        ...(isLabel ? { textColor: 'gray' } : {}),
      },
    );
  }
  const cells = label === undefined ? [cell(value, false)] : [cell(label, true), cell(value, false)];
  const grid = createGridLayout({
    columns: (label === undefined ? [1] : columnRatio).map(factor => ({ kind: 'fraction', factor })),
    columnGap: typeof gap === 'number' ? gap : gap.column,
    ...(justifyContent === undefined ? {} : { justifyContent }),
    alignItems,
    children: cells.map((child, i) => ({
      kind: 'grid',
      child,
      ...(appearance.id === undefined
        ? {}
        : {
            key: label !== undefined && i === 0 ? 'label' : 'value',
            forwardGuides: [BuiltinLayoutAlignmentGuideName.FirstLineCenter],
          }),
    })),
  });
  function anchors(child: LayoutChildResult, width: number, top: number) {
    const points: Record<string, IRPosition> = {};
    for (const guide of child.alignmentGuides ?? []) {
      const y = top + guide.position;
      if (guide.name === 'label/first-line-center') points.in = [anchorOutset?.left ? -anchorOutset.left : 0, y];
      if (guide.name === 'value/first-line-center') {
        points.out = [width + (anchorOutset?.right ?? 0), y];
        if (label === undefined) points.in = [anchorOutset?.left ? -anchorOutset.left : 0, y];
      }
    }
    return points;
  }
  return compileSurfaceContent(
    createSurface({ namespace: 'standard', type: 'surface', ...appearance, child: grid }),
    context,
    grid,
    anchors,
  );
}

function layoutPart(part: BlockPart<Lowered>, color: string): Lowered {
  switch (part.type) {
    case 'blockTitle': {
      const { type: _type, ...props } = part;
      return blockTitle(props);
    }
    case 'blockDescription': {
      const { type: _type, ...props } = part;
      return blockDescription(props);
    }
    case 'blockField': {
      return { node: { namespace: 'standard', ...part }, slots: [] };
    }
    case 'blockSection': {
      const { type: _type, ...props } = part;
      return blockSection(props);
    }
    case 'blockHeader': {
      const { type: _type, ...props } = part;
      return blockHeader(props, color);
    }
    case 'block': {
      const { type, color: _color, ...props } = part;
      return region(type, props, 'column');
    }
    default: {
      const { type, ...props } = part;
      return type === 'blockContent' ? region('content', props, 'column') : region('footer', props, 'row');
    }
  }
}
const authoredSlot = (node: IRChild, from: PropertyPath): Lowered => ({ node, slots: [{ from, to: [] }] });

/** 显式 Scope、Surface 和 Flex 容器不截断主题色；其他 composite 的字段由其 provider 解释。 */
function lowerWrapped(child: IRChild, from: PropertyPath, color: string): Lowered | undefined {
  if (isBlockPart(child)) {
    // 嵌套外框建立自己的颜色作用域，交给注册的 Block definition 编译。
    if (child.type === 'block') return undefined;
    return lower(BlockPartSchema.parse(child), from, color);
  }
  const slots: Array<CompositeSlotTransfer> = [];
  function visit(node: IRChild, path: PropertyPath) {
    const location = [...from, ...path];
    const result = lowerWrapped(node, location, color);
    for (const slot of nested(result ?? authoredSlot(node, location), path)) slots.push(slot);
    return result?.node ?? node;
  }
  if (!('namespace' in child) && child.type === 'scope') {
    const children = child.children.map((node, i) => visit(node, ['children', i]));
    return children.some((node, i) => node !== child.children[i]) ? { node: { ...child, children }, slots } : undefined;
  }
  if ('namespace' in child && child.namespace === 'standard' && child.type === 'surface') {
    const surface = child as IRSurface;
    const content = visit(surface.child, ['child']);
    return content !== surface.child ? { node: { ...surface, child: content }, slots } : undefined;
  }
  if ('namespace' in child && child.namespace === 'layout' && child.type === 'flexLayout') {
    const flex = child as IRFlexLayout;
    const children = flex.children?.map((item, i) => ({ ...item, child: visit(item.child, ['children', i, 'child']) }));
    return children?.some((item, i) => item.child !== flex.children?.[i].child)
      ? { node: { ...flex, children }, slots }
      : undefined;
  }
  return undefined;
}

function lower(source: IRBlock, path: PropertyPath, inherited: string): Lowered {
  const { namespace: _namespace, ...part } = source;
  const color = part.type === 'block' ? (part.color ?? DEFAULT_BLOCK_COLOR) : inherited;
  const mapped = mapBlockChildren(part, (node, slot) => {
    const from = [...path, ...slot];
    if (part.type === 'blockSection' && slot[0] === 'children' && isBlockPart(node) && node.type === 'blockField') {
      const { left, right } = resolveBoxSpacing(sectionPadding(part), 0);
      return {
        node: {
          ...node,
          ...(node.columnRatio === undefined && part.columnRatio ? { columnRatio: part.columnRatio } : {}),
          ...(node.id && !node.anchorOutset && (left || right) ? { anchorOutset: { left, right } } : {}),
        },
        slots: [],
      };
    }
    return isBlockPart(node)
      ? lower(node, from, color)
      : ((color === DEFAULT_BLOCK_COLOR ? undefined : lowerWrapped(node, from, color)) ?? authoredSlot(node, from));
  });
  return layoutPart(mapped, color);
}
/** 在当前尺寸提案下编译语义结构，并返回实际分配包络。 */
export function compileBlock(source: IRBlock, context: CompositeCompileContext): CompositeCompileResult {
  if (source.type === 'blockField') {
    const { namespace: _namespace, type: _type, ...props } = source;
    return compileField(props, context);
  }
  const { node, slots } = lower(source, [], DEFAULT_BLOCK_COLOR);
  const result = requiredLayoutProbe(context, context.transferChild(node, slots), context.proposal);
  return { allocationBounds: result.allocationBounds, children: [context.replay(result)] };
}
