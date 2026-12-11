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

/** 已确定 flex 分配因子和 margin 的子项 */
export type CanonicalFlexLayoutItem = Omit<IRFlexLayoutItem, 'basis' | 'grow' | 'shrink' | 'margin'> &
  Required<Pick<IRFlexLayoutItem, 'basis' | 'grow' | 'shrink'>> & {
    /** 已展开为四边数值的子项外边距 */
    margin: LayoutInsets;
  };

/** Flex 求解器消费的完整容器配置 */
export type CanonicalFlexLayout = Omit<IRFlexLayout, keyof IRLayoutContainerBox | 'children' | 'gap'> &
  CanonicalLayoutContainerBox &
  Required<Pick<IRFlexLayout, 'direction' | 'wrap' | 'justifyContent' | 'alignItems' | 'alignContent'>> & {
    /** 已展开为物理行列间距的配置 */
    gap: Exclude<NonNullable<IRFlexLayout['gap']>, number>;
    /** 按作者顺序排列的已解析 Flex 子项 */
    children: Array<CanonicalFlexLayoutItem>;
  };

/** 在测量前确定 Flex 的容器及子项配置 */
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
