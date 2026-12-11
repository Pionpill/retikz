import type { IRChild, IRNode, IRNodeLabelSidePosition, IRScope } from '@retikz/core';
import type { IRFlexLayoutItem } from '@retikz/layout';
import { createFlexLayout, FlexLayoutDirection, LayoutAlignment, LayoutOverflow } from '@retikz/layout';
import type { IRSurface } from '@retikz/standard/presentation';
import { createSurface } from '@retikz/standard/presentation';

import type { CanonicalGroup } from '../../resolve';
import type { IRGroup, IRGroupCaptionText } from '../../schemas';

const DEFAULT_GROUP_PADDING = 10;

const DEFAULT_GROUP_LABEL_POSITION: IRNodeLabelSidePosition = { side: 'bottom', fraction: 0 };

const DEFAULT_GROUP_LABEL_FONT = { size: 'xs' as const };

const DEFAULT_GROUP_LABEL_TEXT_COLOR = 'gray' as const;

const DEFAULT_CAPTION_GAP = 4;

/** 分组标题区下沉后的子元素、相对位置与正文间距 */
export type GroupCaptionComposition = Readonly<{
  /** 已下沉为 Flex 布局的标题区子元素 */
  child: IRChild;
  /** 标题区位于正文上方或下方 */
  side: 'top' | 'bottom';
  /** 标题区与正文之间的间距，单位为用户单位 */
  bodyGap: number;
}>;

/**
 * 从 Group IR 中提取透传给 Core Scope 的属性，剔除分组外框、标题区与 Graph 上下文字段
 *
 * @param source 分组 IR
 * @returns 可直接用于构造 Core Scope 的属性对象
 */
export const groupScopeProps = (source: IRGroup): Omit<IRScope, 'type' | 'children'> => {
  const {
    namespace: _namespace,
    type: _type,
    defaultGraph: _defaultGraph,
    graphRules: _graphRules,
    caption: _caption,
    labels: _labels,
    padding: _padding,
    background: _background,
    border: _border,
    cornerRadius: _cornerRadius,
    overflow: _overflow,
    children: _children,
    ...scope
  } = source;
  void _namespace;
  void _type;
  void _defaultGraph;
  void _graphRules;
  void _caption;
  void _labels;
  void _padding;
  void _background;
  void _border;
  void _cornerRadius;
  void _overflow;
  void _children;

  return scope;
};

/** 生成独立的标题区文本节点，重置可能继承的默认节点样式 */
const captionNode = (text: IRGroupCaptionText, kind: 'title' | 'description'): IRNode => {
  const defaultFont = kind === 'title' ? { size: 'sm' as const } : { size: 'xs' as const };
  return {
    type: 'node',
    position: [0, 0],
    shape: 'rectangle',
    scale: 1,
    rotate: 0,
    text: text.text,
    style: {
      fill: 'none',
      stroke: 'none',
      textColor: 'currentColor',
      opacity: kind === 'description' ? 0.7 : 1,
      ...(text.textColor === undefined ? {} : { textColor: text.textColor }),
      ...(text.opacity === undefined ? {} : { opacity: text.opacity }),
      font: { ...defaultFont, ...text.font },
    },
    layout: {
      padding: 0,
      margin: 0,
      minimumSize: 0,
      ...(text.align === undefined ? {} : { textAlign: text.align }),
      ...(text.lineHeight === undefined ? {} : { lineHeight: text.lineHeight }),
      ...(text.maxTextWidth === undefined ? {} : { maxTextWidth: text.maxTextWidth }),
    },
  };
};

const flexItem = (key: string, child: IRChild): IRFlexLayoutItem => ({
  kind: 'flex',
  key,
  child,
  margin: 0,
  basis: 'content',
  grow: 0,
  shrink: 1,
});

/** 将标题区中的标题与描述下沉为基于 Flex 布局的组合子元素 */
const captionContent = (source: IRGroup): IRChild | undefined => {
  const caption = source.caption;
  if (caption === undefined) return undefined;

  const items: Array<IRFlexLayoutItem> = [];
  if (caption.title !== undefined) items.push(flexItem('title', captionNode(caption.title, 'title')));
  if (caption.description !== undefined) {
    items.push(flexItem('description', captionNode(caption.description, 'description')));
  }

  const layout = createFlexLayout({
    direction: caption.direction === 'vertical' ? FlexLayoutDirection.Column : FlexLayoutDirection.Row,
    gap: caption.itemGap ?? DEFAULT_CAPTION_GAP,
    alignItems: LayoutAlignment.Start,
    children: items,
  });

  return {
    type: 'scope',
    children: [layout],
    defaults: { reset: ['node'] },
  };
};

/**
 * 将分组的 `caption` 配置下沉为可供外框测量与最终绘制共用的组合片段
 *
 * @param source 分组 IR
 * @returns 标题区组合片段；未配置 `caption` 时返回 `undefined`
 */
export const lowerGroupCaptionComposition = (source: IRGroup): GroupCaptionComposition | undefined => {
  const child = captionContent(source);
  if (child === undefined) return undefined;

  return {
    child,
    side: source.caption?.side === 'bottom' ? 'bottom' : 'top',
    bodyGap: source.caption?.bodyGap ?? DEFAULT_CAPTION_GAP,
  };
};

/** 组合标题区与正文子节点，生成 Surface 唯一的直接子元素 */
const groupContent = (group: CanonicalGroup): IRChild => {
  const caption = lowerGroupCaptionComposition(group.source);
  const body: IRChild | undefined =
    group.children.length === 0 ? undefined : { type: 'scope', children: [...group.children] };
  if (caption === undefined && body === undefined) return { type: 'scope', children: [] };
  if (caption === undefined) return body!;
  if (body === undefined) return caption.child;

  const top = caption.side === 'top';

  return createFlexLayout({
    direction: FlexLayoutDirection.Column,
    gap: caption.bodyGap,
    alignItems: LayoutAlignment.Stretch,
    children: top
      ? [flexItem('caption', caption.child), flexItem('body', body)]
      : [flexItem('body', body), flexItem('caption', caption.child)],
  });
};

/**
 * 读取分组外框的有效内边距，优先采用显式 `padding`，省略时回退到 `10`
 *
 * @param group 已解析的规范分组
 * @returns 分组外框内边距配置
 */
export const groupPaddingOf = (group: CanonicalGroup) => group.source.padding ?? DEFAULT_GROUP_PADDING;

/**
 * 将规范分组下沉为 Standard `Surface` 组合节点
 *
 * @param group 已解析的规范分组
 * @returns 包含外框外观、标题区与正文的 Surface IR
 */
export const lowerGroupSurface = (group: CanonicalGroup): IRSurface =>
  createSurface({
    namespace: 'standard',
    type: 'surface',
    child: groupContent(group),
    padding: groupPaddingOf(group),
    overflow: group.source.overflow ?? LayoutOverflow.Visible,
    background: group.source.background ?? group.shellAppearance.background,
    border: group.source.border ?? group.shellAppearance.border,
    cornerRadius: group.source.cornerRadius ?? group.shellAppearance.cornerRadius,
  });

/**
 * 创建与分组最终外框尺寸重合的透明 Core Node，用于承载附着在分组边界的 `labels`
 *
 * @param source 分组 IR
 * @param width 探测得到的分组外框宽度
 * @param height 探测得到的分组外框高度
 * @returns 承载分组边界标签的透明矩形 Core Node
 */
export const lowerGroupLabelHost = (source: IRGroup, width: number, height: number): IRNode => ({
  type: 'node',
  position: [width / 2, height / 2],
  shape: 'rectangle',
  scale: 1,
  rotate: 0,
  ...(source.labels === undefined
    ? {}
    : {
        label: source.labels.map(label => ({
          ...label,
          font: { ...label.font, size: label.font?.size ?? DEFAULT_GROUP_LABEL_FONT.size },
          textColor: label.textColor ?? DEFAULT_GROUP_LABEL_TEXT_COLOR,
          align: label.align ?? 'start',
          position: label.position ?? DEFAULT_GROUP_LABEL_POSITION,
        })),
      }),
  style: { fill: 'none', stroke: 'none', textColor: 'currentColor', opacity: 1 },
  layout: { padding: 0, margin: 0, minimumSize: { width, height } },
});
