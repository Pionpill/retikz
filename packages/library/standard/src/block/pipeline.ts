import { BuiltinLayoutAlignmentGuideName, naturalLayoutProposal, resolveBoxSpacing } from '@retikz/core';
import type {
  CompositeCompileContext,
  CompositeEvaluationResult,
  CompositeSlotTransfer,
  IRChild,
  IRNode,
  IRTextBlock,
  LayoutChildResult,
  LayoutProposal,
} from '@retikz/core';
import { mergeDefinedProperties } from '@retikz/foundation';
import type { PropertyPath } from '@retikz/foundation';
import { compileGridLayout, createGridLayout, requiredLayoutProbe } from '@retikz/layout';
import type { IRFlexLayout, IRFlexLayoutItem } from '@retikz/layout';

import { createSurface } from '../presentation';
import type { IRSurface } from '../presentation';
import { compileSurfaceContent } from '../presentation/surface/pipeline';
import { evaluateBlockChild } from './evaluate';
import { fieldReference } from './field-shape';
import { BlockPartSchema, isBlockPart } from './schema';
import type {
  BlockFieldOptions,
  BlockHeaderOptions,
  BlockPart,
  BlockRegionOptions,
  BlockSectionOptions,
  BlockTextOptions,
  IRBlock,
} from './schema';
import { mapBlockChildren } from './slots';
import {
  BLOCK_ELLIPSIS_TEXT_LAYOUT,
  BLOCK_HEADER_CONTENT_GAP,
  BLOCK_STRUCTURE_DEFAULTS,
  BLOCK_TEXT_LAYOUT,
  composeBlockDescription,
  composeBlockTitle,
  composeText,
} from './structure';
import { blockAffixAppearance, DEFAULT_BLOCK_COLOR } from './theme';

type SurfaceOptions = Omit<IRSurface, 'type' | 'namespace' | 'child'>;

type FlexOptions = Omit<IRFlexLayout, 'type' | 'namespace' | 'children'>;

type FlexItem<TChild> = Omit<IRFlexLayoutItem, 'child'> & { child: TChild };

/** 展开后的布局子节点以及原输入子项在新树中的槽位映射，用于保留嵌套第三方组件的运行时上下文 */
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
    slots: children.flatMap(({ child }, index) => nested(child, ['children', index, 'child'])),
  }),
};

const itemsOf = (children: Array<Lowered>): Array<FlexItem<Lowered>> =>
  children.map(child => ({ kind: 'flex', child }));

const plainText = (
  text: string,
  layout?: Pick<NonNullable<IRNode['layout']>, 'maxTextWidth' | 'textWrap' | 'textOverflow'>,
  style?: Pick<NonNullable<IRNode['style']>, 'font' | 'textColor'>,
) =>
  host.node({
    type: 'node',
    text,
    layout: { ...BLOCK_TEXT_LAYOUT, ...layout },
    style: { fill: 'none', stroke: 'none', ...style },
  });

const wrapRegion = (appearance: SurfaceOptions, size: FlexOptions['size'], child: Lowered): Lowered => {
  const surface = host.surface({ ...appearance, child });
  return size === undefined
    ? surface
    : host.flex({ direction: 'column', size, children: [{ kind: 'flex', grow: 1, child: surface }] });
};

const region = (
  role: keyof typeof BLOCK_STRUCTURE_DEFAULTS,
  options: BlockRegionOptions<Lowered>,
  direction: FlexOptions['direction'],
  items?: Array<FlexItem<Lowered>>,
): Lowered => {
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

const blockTitle = (options: BlockTextOptions, note?: string): Lowered => {
  const title = host.node(composeBlockTitle(options));
  if (!note) return title;

  return host.flex({
    direction: 'row',
    alignItems: 'end',
    gap: 4,
    children: [
      { kind: 'flex', min: 0, child: title },
      {
        kind: 'flex',
        min: 0,
        child: plainText(
          note,
          { textWrap: 'nowrap', textOverflow: { mode: 'ellipsis', maxLines: 1 } },
          { font: { size: 'xs' }, textColor: 'gray' },
        ),
      },
    ],
  });
};

const blockDescription = (options: BlockTextOptions): Lowered => host.node(composeBlockDescription(options));

const headerRow = ({
  prefix,
  suffix,
  children = [],
  contentGap = BLOCK_HEADER_CONTENT_GAP,
  ...options
}: BlockHeaderOptions<Lowered> = {}): Lowered => {
  const items: Array<FlexItem<Lowered>> = [];
  if (prefix !== undefined) items.push({ kind: 'flex', shrink: 0, child: prefix });
  if (children.length) {
    items.push({
      kind: 'flex',
      grow: 1,
      min: 0,
      child: host.flex({ direction: 'column', gap: contentGap, children: itemsOf(children) }),
    });
  }
  if (suffix !== undefined) items.push({ kind: 'flex', shrink: 0, child: suffix });

  return region('header', options, 'row', items);
};

const affix = (child: Lowered, color: string, slot: 'prefix' | 'suffix'): Lowered =>
  host.surface({
    ...blockAffixAppearance(color, slot),
    child,
  });

const blockHeader = ({ prefix, suffix, ...options }: BlockHeaderOptions<Lowered>, color: string): Lowered =>
  headerRow({
    ...options,
    prefix: prefix == null ? undefined : affix(prefix, color, 'prefix'),
    suffix: suffix == null ? undefined : affix(suffix, color, 'suffix'),
  });

const sectionPadding = (section: Pick<BlockSectionOptions<unknown>, 'padding' | 'title' | 'summary'>) =>
  section.padding ??
  (section.title !== undefined || section.summary !== undefined ? 8 : BLOCK_STRUCTURE_DEFAULTS.section.padding);

const blockSection = ({
  title,
  hideTitle,
  summary,
  footnote,
  children = [],
  columnRatio: _ratio,
  fieldDirection,
  ...options
}: BlockSectionOptions<Lowered> = {}): Lowered => {
  void _ratio;
  const gap = options.gap ?? (fieldDirection === 'column' ? 6 : undefined);
  const footer = footnote ? [plainText(footnote, undefined, { font: { size: 12 }, textColor: 'gray' })] : [];
  if (title === undefined && summary === undefined)
    return region('section', { ...options, gap, children: [...children, ...footer] }, 'column');

  const heading = headerRow({
    alignItems: 'center',
    padding: 0,
    children:
      title === undefined || hideTitle ? [] : [plainText(title, undefined, { font: { size: 14 }, textColor: 'gray' })],
    suffix: typeof summary === 'string' ? plainText(summary) : summary,
  });

  return region(
    'section',
    {
      padding: sectionPadding({ ...options, title, summary }),
      cornerRadius: 5,
      background: { fill: 'currentColor', opacity: { fill: 0.04 } },
      ...options,
      gap,
      children: hideTitle && summary === undefined ? [...children, ...footer] : [heading, ...children, ...footer],
    },
    'column',
  );
};

const firstBaseline = (result: LayoutChildResult): number | undefined =>
  result.alignmentGuides?.find(guide => guide.name === BuiltinLayoutAlignmentGuideName.FirstBaseline)?.position;

const firstHardLine = (text: IRTextBlock): IRTextBlock => {
  const line = typeof text === 'string' ? text : text[0];
  const beforeBreak = (value: string) => value.split(/\r\n|[\r\n]/u, 1)[0];
  if (typeof line === 'string') return beforeBreak(line);
  if ('text' in line) return [{ ...line, text: beforeBreak(line.text) }];

  const segments: typeof line.segments = [];
  for (const segment of line.segments) {
    if ('text' in segment && /[\r\n]/u.test(segment.text)) {
      segments.push({ ...segment, text: beforeBreak(segment.text) });
      break;
    }
    segments.push(segment);
  }

  return [{ ...line, segments }];
};

/**
 * 借助宿主文本测量结果计算单元格首行文字视觉中心相对节点参考系的纵坐标偏移
 * @description 同时处理自动折行后的首条物理行以及节点旋转后的投影偏移，保证具名字段的 `in`/`out` 锚点精确落在首行中点
 * @param context 当前复合组件编译上下文
 * @param cell 待测量的文本单元格节点
 * @param width 单元格分配到的槽位宽度
 * @returns 首行文字视觉中心的纵坐标偏移值
 */
const firstLineCenter = (context: CompositeCompileContext, cell: IRNode, width: number): number => {
  const proposal: LayoutProposal = { x: { kind: 'exact', value: width }, y: naturalLayoutProposal.y };
  const id = cell.id ?? 'cell';
  const layout = requiredLayoutProbe(context, { ...cell, id }, proposal);

  const sample: IRNode = {
    type: 'node',
    shape: 'rectangle',
    position: [0, 0],
    rotate: 0,
    text: firstHardLine(cell.text!),
    style: cell.style,
    scale: cell.scale,
    layout: { padding: 0, margin: 0, minimumSize: 0, lineHeight: cell.layout?.lineHeight },
  };
  const natural = requiredLayoutProbe(context, sample, naturalLayoutProposal);
  const padding = resolveBoxSpacing(cell.layout?.padding, 0);
  const margin = resolveBoxSpacing(cell.layout?.margin, 0);
  const sx = typeof cell.scale === 'number' ? cell.scale : (cell.scale?.x ?? cell.scale?.default ?? 1);
  const sy = typeof cell.scale === 'number' ? cell.scale : (cell.scale?.y ?? cell.scale?.default ?? 1);
  const available = (cell.layout?.width ?? width / sx - margin.left - margin.right) - padding.left - padding.right;
  const budget = Math.min(available, cell.layout?.maxTextWidth ?? Infinity);

  let bias = firstBaseline(natural) ?? 0;
  if (cell.layout?.textWrap !== 'nowrap' && budget > 0 && natural.allocationBounds.width > budget * sx) {
    // 以未折行样本的高度作为统一行槽，再在实际宽度下测量
    // 即使后面的字或公式更高，取到的也是第一条物理行的基线偏移
    const slot = natural.allocationBounds.height;
    const wrapped = requiredLayoutProbe(
      context,
      {
        ...sample,
        layout: { ...sample.layout, lineHeight: slot / sy, maxTextWidth: budget },
      },
      naturalLayoutProposal,
    );
    bias = (firstBaseline(wrapped) ?? 0) - wrapped.allocationBounds.y - slot / 2;
  }

  const baseline = firstBaseline(layout);
  if (baseline !== undefined) return baseline - bias;

  // 旋转后的基线不是水平线；按实际边界查询文字中心，再投影局部首行高度
  const target = (anchor: string) => ({ id, anchor, boundary: 'rectangle' as const });
  const {
    points: [left, right],
  } = context.resolvePathTargets(layout, {
    source: target('center'),
    points: [target('left'), target('right')],
  });
  const dx = right[0] - left[0];
  const dy = right[1] - left[1];
  const angle = Math.atan2(dy, dx);
  const unrotated = requiredLayoutProbe(
    context,
    { ...cell, position: [0, 0], rotate: 0 },
    {
      ...proposal,
      x: { kind: 'exact', value: Math.hypot(dx, dy) },
    },
  );

  return (
    (left[1] + right[1]) / 2 +
    ((firstBaseline(unrotated) ?? 0) - bias - ((padding.bottom - padding.top) * sy) / 2) * Math.cos(angle) -
    (((padding.right - padding.left) * sx) / 2) * Math.sin(angle)
  );
};

/**
 * 编译 `blockField` 节点为网格布局与表面容器的组合结果
 * @description 当字段带有 `id` 时，额外依据每列最终槽位与首行视觉中心生成透明的 `standard.blockField` 引用节点以发布 `in`/`out` 锚点
 * @param options 字段行配置项（不含 `namespace` 与 `type`）
 * @param context 当前复合组件编译上下文
 * @returns 对应评估阶段的尺寸贡献或布局回放结果
 */
const compileField = (options: BlockFieldOptions, context: CompositeCompileContext): CompositeEvaluationResult => {
  const { size, ...row } = options;
  if (size !== undefined) {
    const child: Lowered = { node: { namespace: 'standard', type: 'blockField', ...row }, slots: [] };
    const wrapper = host.flex({ direction: 'column', size, children: [{ kind: 'flex', grow: 1, child }] });
    return evaluateBlockChild(context, wrapper.node);
  }

  const {
    label,
    value,
    anchorOutset,
    columnRatio = [1, 2],
    direction = 'row',
    gap,
    justifyContent,
    alignItems = 'start',
    ...appearance
  } = row;
  const stacked = direction === 'column' && label !== undefined;
  const twoColumnRow = label !== undefined && !stacked;
  const cellLayoutDefaults = twoColumnRow ? BLOCK_ELLIPSIS_TEXT_LAYOUT : BLOCK_TEXT_LAYOUT;

  const createCell = (input: string | BlockTextOptions, isLabel: boolean) =>
    composeText(
      typeof input === 'string' ? { text: input } : input,
      {
        fill: 'none',
        stroke: 'none',
        font: { size: 14 },
        ...(isLabel ? { textColor: 'gray' } : {}),
      },
      cellLayoutDefaults,
    );

  const cells = label === undefined ? [createCell(value, false)] : [createCell(label, true), createCell(value, false)];
  const resolvedGap = gap ?? (stacked ? 2 : 8);
  const columnGap = typeof resolvedGap === 'number' ? resolvedGap : resolvedGap.column;
  const rowGap = typeof resolvedGap === 'number' ? resolvedGap : resolvedGap.row;

  let naturalGridWidth: number | undefined;
  if (
    twoColumnRow &&
    ((context.proposal.x.kind === 'intrinsic' && context.proposal.x.mode === 'natural') ||
      context.proposal.x.kind === 'range')
  ) {
    const padding = resolveBoxSpacing(appearance.padding, 0);
    const padX = padding.left + padding.right;
    if (context.proposal.x.kind !== 'range' || context.proposal.x.max === undefined || context.proposal.x.max >= padX) {
      const widths = cells.map(node => {
        const probe = context.measureChild(node, naturalLayoutProposal, 'x');
        if (probe.kind === 'failed') return context.raise(probe.failure);
        return probe.result.axis === 'x' ? probe.result.width : 0;
      });
      const [labelRatio, valueRatio] = columnRatio;
      const proportional =
        Math.max(widths[0] / labelRatio, widths[1] / valueRatio) * (labelRatio + valueRatio) + columnGap;

      if (context.proposal.x.kind === 'range') {
        const innerMax = context.proposal.x.max === undefined ? Infinity : Math.max(0, context.proposal.x.max - padX);
        const innerMin = Math.max(0, context.proposal.x.min - padX);
        naturalGridWidth = Math.max(innerMin, Math.min(innerMax, proportional));
      } else {
        naturalGridWidth = proportional;
      }
    }
  }

  const grid = createGridLayout({
    columns: (label === undefined || stacked ? [1] : columnRatio).map(factor => ({ kind: 'fraction', factor })),
    ...(naturalGridWidth === undefined ? {} : { size: { x: { kind: 'fixed', value: naturalGridWidth } } }),
    ...(stacked ? { rowGap } : { columnGap }),
    ...(justifyContent === undefined ? {} : { justifyContent }),
    alignItems,
    children: cells.map(child => ({ kind: 'grid', child })),
  });
  const surface = createSurface({ namespace: 'standard', type: 'surface', ...appearance, child: grid });
  if (context.evaluation.kind === 'contribution') return evaluateBlockChild(context, surface);

  return compileSurfaceContent(surface, context, (next, proposal) => {
    if (!appearance.id) {
      const result = requiredLayoutProbe(next, grid, proposal);
      return { bounds: result.allocationBounds, size: result.slotSize, children: [next.replay(result)] };
    }

    // 借助网格布局产物获取每列的最终槽位与平移量，用于计算具名字段首行锚点
    const handles = cells.map(node => next.bindChild(node, []));
    const result = compileGridLayout(grid, {
      ...next,
      proposal,
      evaluation: { kind: 'layout' },
      selectSourceChild: path => handles[Number(path[1])],
    });
    const artifact = result.artifact!;
    const bounds = artifact.container.allocationBounds;
    const centers = artifact.items.map(
      (item, index) => item.translation.y + firstLineCenter(next, cells[index], item.slotBounds.width),
    );

    return {
      bounds,
      size: bounds,
      children: result.children,
      reference: (id, width, height, top) =>
        fieldReference(id, width, height, top + centers[0], top + centers[centers.length - 1], anchorOutset),
    };
  });
};

const layoutPart = (part: BlockPart<Lowered>, color: string, note?: string): Lowered => {
  switch (part.type) {
    case 'blockTitle': {
      const { type: _type, ...props } = part;
      void _type;
      return blockTitle(props, note);
    }
    case 'blockDescription': {
      const { type: _type, ...props } = part;
      void _type;
      return blockDescription(props);
    }
    case 'blockField': {
      return { node: { namespace: 'standard', ...part }, slots: [] };
    }
    case 'blockSection': {
      const { type: _type, ...props } = part;
      void _type;
      return blockSection(props);
    }
    case 'blockHeader': {
      const { type: _type, ...props } = part;
      void _type;
      return blockHeader(props, color);
    }
    case 'block': {
      const { type, color: _color, note: _note, ...props } = part;
      void _color;
      void _note;
      return region(type, props, 'column');
    }
    default: {
      const { type, ...props } = part;
      return type === 'blockContent' ? region('content', props, 'column') : region('footer', props, 'row');
    }
  }
};

const authoredSlot = (node: IRChild, from: PropertyPath): Lowered => ({ node, slots: [{ from, to: [] }] });

/**
 * 递归穿透显式 `scope`、`surface` 与 `flexLayout` 容器，将内部嵌套的非根 Block 部件一并展开并继续传递父级主题色
 * @description 遇到嵌套的根 `block`（建立独立主题色作用域）或容器内部无任何非根 Block 部件需要展开时返回 `undefined`
 * @param child 待检查的子节点
 * @param from 当前子节点在原输入树中的属性路径
 * @param color 从外层 `block` 继承的主题强调色
 * @returns 展开后的布局结果与槽位映射；无需展开时返回 `undefined`
 */
const lowerWrapped = (child: IRChild, from: PropertyPath, color: string): Lowered | undefined => {
  if (isBlockPart(child)) {
    // 嵌套外框建立自己的颜色作用域，交给注册的 Block definition 编译
    if (child.type === 'block') return undefined;
    return lowerBlock(BlockPartSchema.parse(child), from, color);
  }

  const slots: Array<CompositeSlotTransfer> = [];
  const visit = (node: IRChild, path: PropertyPath) => {
    const location = [...from, ...path];
    const result = lowerWrapped(node, location, color);
    for (const slot of nested(result ?? authoredSlot(node, location), path)) slots.push(slot);
    return result?.node ?? node;
  };

  if (!('namespace' in child) && child.type === 'scope') {
    const children = child.children.map((node, index) => visit(node, ['children', index]));
    return children.some((node, index) => node !== child.children[index])
      ? { node: { ...child, children }, slots }
      : undefined;
  }

  if ('namespace' in child && child.namespace === 'standard' && child.type === 'surface') {
    const surface = child as IRSurface;
    const content = visit(surface.child, ['child']);
    return content !== surface.child ? { node: { ...surface, child: content }, slots } : undefined;
  }

  if ('namespace' in child && child.namespace === 'layout' && child.type === 'flexLayout') {
    const flex = child as IRFlexLayout;
    const children = flex.children?.map((item, index) => ({
      ...item,
      child: visit(item.child, ['children', index, 'child']),
    }));
    return children?.some((item, index) => item.child !== flex.children?.[index].child)
      ? { node: { ...flex, children }, slots }
      : undefined;
  }

  return undefined;
};

/**
 * 将非字段类的 Block 部件递归展开为 Surface 与 Flex 布局树，并向下传递主题色、副标题附注及分区对直接子字段的默认配置
 * @param source 待展开的 Block IR 节点
 * @param path 当前节点在原输入树中的属性路径
 * @param inherited 从外层继承的主题强调色
 * @param note 从直接父级 `block` 传递到主标题旁的附注文本
 * @returns 展开后的底层布局节点与槽位映射
 */
const lowerBlock = (source: IRBlock, path: PropertyPath, inherited: string, note?: string): Lowered => {
  const { namespace: _namespace, ...part } = source;
  void _namespace;
  const color = part.type === 'block' ? (part.color ?? DEFAULT_BLOCK_COLOR) : inherited;

  const mapped = mapBlockChildren(part, (node, slot) => {
    const from = [...path, ...slot];
    if (part.type === 'blockSection' && slot[0] === 'children' && isBlockPart(node) && node.type === 'blockField') {
      const { left, right } = resolveBoxSpacing(sectionPadding(part), 0);
      return {
        node: {
          ...node,
          ...(node.columnRatio === undefined && part.columnRatio ? { columnRatio: part.columnRatio } : {}),
          ...(node.direction === undefined && part.fieldDirection ? { direction: part.fieldDirection } : {}),
          ...(node.id && !node.anchorOutset && (left || right) ? { anchorOutset: { left, right } } : {}),
        },
        slots: [],
      };
    }

    if (isBlockPart(node)) {
      const childNote =
        part.type === 'block' && node.type === 'blockHeader'
          ? part.note
          : part.type === 'blockHeader' && node.type === 'blockTitle' && slot[0] === 'children'
            ? note
            : undefined;
      return lowerBlock(node, from, color, childNote);
    }

    return (color === DEFAULT_BLOCK_COLOR ? undefined : lowerWrapped(node, from, color)) ?? authoredSlot(node, from);
  });

  return layoutPart(mapped, color, note);
};

/**
 * 在当前复合组件编译上下文中编译任意 Standard Block 部件
 * @description `blockField` 会直接走网格与表面编译路径并在具名时发布首行 `in`/`out` 锚点；其余部件先展开为 Surface 与 Flex 布局树，
 * 再按当前评估阶段执行尺寸贡献查询或正式布局回放
 * @param source 待编译的 Block IR 节点
 * @param context 当前复合组件编译上下文
 * @returns 对应评估阶段的尺寸贡献或布局回放结果
 */
export const compileBlock = (source: IRBlock, context: CompositeCompileContext): CompositeEvaluationResult => {
  if (source.type === 'blockField') {
    const { namespace: _namespace, type: _type, ...props } = source;
    void _namespace;
    void _type;
    return compileField(props, context);
  }

  const { node, slots } = lowerBlock(source, [], DEFAULT_BLOCK_COLOR);
  return evaluateBlockChild(context, context.transferChild(node, slots));
};
