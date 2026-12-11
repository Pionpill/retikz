import { resolveBoxSpacing } from '@retikz/core';

import type { CanonicalLayoutContainerBox, IRLayoutContainerBox, LayoutInsets } from '../_layout';
import { resolveLayoutContainerBox } from '../_layout';
import { FlexLayoutItemSchema, FlexLayoutSchema } from './schema';
import type { IRFlexLayout, IRFlexLayoutItem } from './schema';

const DEFAULT_FLEX_DIRECTION = FlexLayoutSchema.shape.direction.parse(undefined);
const DEFAULT_FLEX_WRAP = FlexLayoutSchema.shape.wrap.parse(undefined);
const DEFAULT_FLEX_GAP = FlexLayoutSchema.shape.gap.parse(undefined);
const DEFAULT_FLEX_JUSTIFY_CONTENT = FlexLayoutSchema.shape.justifyContent.parse(undefined);
const DEFAULT_FLEX_ALIGN_ITEMS = FlexLayoutSchema.shape.alignItems.parse(undefined);
const DEFAULT_FLEX_ALIGN_CONTENT = FlexLayoutSchema.shape.alignContent.parse(undefined);
const DEFAULT_FLEX_ITEM_BASIS = FlexLayoutItemSchema.shape.basis.parse(undefined);
const DEFAULT_FLEX_ITEM_GROW = FlexLayoutItemSchema.shape.grow.parse(undefined);
const DEFAULT_FLEX_ITEM_SHRINK = FlexLayoutItemSchema.shape.shrink.parse(undefined);

/** 已补全默认弹性参数并展开四边外边距的 Flex 子项配置 */
export type CanonicalFlexLayoutItem = Omit<IRFlexLayoutItem, 'basis' | 'grow' | 'shrink' | 'margin'> &
  Required<Pick<IRFlexLayoutItem, 'basis' | 'grow' | 'shrink'>> & {
    /** 已展开为四边数值的子项外边距 */
    margin: LayoutInsets;
  };

/** 供 Flex 布局求解管线使用的完整规范化容器配置 */
export type CanonicalFlexLayout = Omit<IRFlexLayout, keyof IRLayoutContainerBox | 'children' | 'gap'> &
  CanonicalLayoutContainerBox &
  Required<Pick<IRFlexLayout, 'direction' | 'wrap' | 'justifyContent' | 'alignItems' | 'alignContent'>> & {
    /** 已展开为独立行列数值的间距配置 */
    gap: Exclude<NonNullable<IRFlexLayout['gap']>, number>;
    /** 按原始输入顺序排列的已规范化 Flex 子项列表 */
    children: Array<CanonicalFlexLayoutItem>;
  };

/**
 * 将稀疏的 Flex 源配置补全默认值并展开简写，生成可供测量与求解使用的规范化配置
 *
 * @param source 原始 Flex 布局源 IR 配置
 * @returns 已补全容器盒模型、排列参数、行列间距及各子项默认值的规范化配置
 */
export const resolveFlexLayout = (source: IRFlexLayout): CanonicalFlexLayout => {
  const gap = source.gap ?? DEFAULT_FLEX_GAP;
  return {
    ...source,
    ...resolveLayoutContainerBox(source),
    direction: source.direction ?? DEFAULT_FLEX_DIRECTION,
    wrap: source.wrap ?? DEFAULT_FLEX_WRAP,
    gap: typeof gap === 'number' ? { column: gap, row: gap } : gap,
    justifyContent: source.justifyContent ?? DEFAULT_FLEX_JUSTIFY_CONTENT,
    alignItems: source.alignItems ?? DEFAULT_FLEX_ALIGN_ITEMS,
    alignContent: source.alignContent ?? DEFAULT_FLEX_ALIGN_CONTENT,
    children: (source.children ?? []).map(item => ({
      ...item,
      margin: resolveBoxSpacing(item.margin, 0),
      basis: item.basis ?? DEFAULT_FLEX_ITEM_BASIS,
      grow: item.grow ?? DEFAULT_FLEX_ITEM_GROW,
      shrink: item.shrink ?? DEFAULT_FLEX_ITEM_SHRINK,
    })),
  };
};
