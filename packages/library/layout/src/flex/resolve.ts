import { resolveBoxSpacing } from '@retikz/core';

import type { CanonicalLayoutContainerBox, IRLayoutContainerBox } from '../shared';
import { resolveLayoutContainerBox } from '../shared';
import { FlexLayoutItemSchema, FlexLayoutSchema } from './schema';
import type { IRFlexLayout, IRFlexLayoutItem } from './types';

/** 已确定 flex 分配因子和 margin 的子项 */
export type CanonicalFlexLayoutItem = Omit<IRFlexLayoutItem, 'basis' | 'grow' | 'shrink' | 'margin'> &
  Required<Pick<IRFlexLayoutItem, 'basis' | 'grow' | 'shrink'>> & {
    /** 已展开为四边数值的子项外边距 */
    margin: ReturnType<typeof resolveBoxSpacing>;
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
  const gap = source.gap ?? FlexLayoutSchema.shape.gap.parse(undefined);
  return {
    ...source,
    ...resolveLayoutContainerBox(source),
    direction: source.direction ?? FlexLayoutSchema.shape.direction.parse(undefined),
    wrap: source.wrap ?? FlexLayoutSchema.shape.wrap.parse(undefined),
    gap: typeof gap === 'number' ? { column: gap, row: gap } : gap,
    justifyContent: source.justifyContent ?? FlexLayoutSchema.shape.justifyContent.parse(undefined),
    alignItems: source.alignItems ?? FlexLayoutSchema.shape.alignItems.parse(undefined),
    alignContent: source.alignContent ?? FlexLayoutSchema.shape.alignContent.parse(undefined),
    children: (source.children ?? FlexLayoutSchema.shape.children.parse(undefined)).map(item => ({
      ...item,
      margin: resolveBoxSpacing(item.margin, 0),
      basis: item.basis ?? FlexLayoutItemSchema.shape.basis.parse(undefined),
      grow: item.grow ?? FlexLayoutItemSchema.shape.grow.parse(undefined),
      shrink: item.shrink ?? FlexLayoutItemSchema.shape.shrink.parse(undefined),
    })),
  };
};
