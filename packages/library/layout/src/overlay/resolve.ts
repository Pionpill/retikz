import { resolveBoxSpacing } from '@retikz/core';

import type { CanonicalLayoutContainerBox, IRLayoutContainerBox } from '../shared';
import { resolveLayoutContainerBox } from '../shared';
import { OverlayLayoutItemSchema, OverlayLayoutSchema } from './schema';
import type { IROverlayLayout, IROverlayLayoutItem } from './types';

type PositionedPlacement = Extract<NonNullable<IROverlayLayoutItem['placement']>, { kind: 'positioned' }>;

/** 已展开定位锚点的 Overlay 放置配置 */
export type CanonicalOverlayPlacement =
  | Exclude<NonNullable<IROverlayLayoutItem['placement']>, PositionedPlacement>
  | (Omit<PositionedPlacement, 'anchor'> & {
      /** 坐标放置时用于匹配目标位置的完整二维锚点 */
      anchor: Required<NonNullable<PositionedPlacement['anchor']>>;
    });

/** 已确定定位、偏移及堆叠的 Overlay 子项 */
export type CanonicalOverlayLayoutItem = Omit<IROverlayLayoutItem, 'margin' | 'placement' | 'offset'> &
  Required<Pick<IROverlayLayoutItem, 'sizeParticipation' | 'zIndex'>> & {
    /** 已展开为四边数值的子项外边距 */
    margin: ReturnType<typeof resolveBoxSpacing>;
    /** 已确定判别分支及默认值的放置策略 */
    placement: CanonicalOverlayPlacement;
    /** 已补齐水平与垂直分量的放置偏移 */
    offset: Required<NonNullable<IROverlayLayoutItem['offset']>>;
  };

/** Overlay 求解器消费的完整容器配置 */
export type CanonicalOverlayLayout = Pick<IROverlayLayout, 'id' | 'key'> &
  Required<Omit<IROverlayLayout, keyof IRLayoutContainerBox | 'children' | 'id' | 'key'>> &
  CanonicalLayoutContainerBox & {
    /** 按作者顺序排列的已解析 Overlay 子项 */
    children: Array<CanonicalOverlayLayoutItem>;
  };

/** 在测量前确定 Overlay 容器、定位简写与堆叠配置 */
export const resolveOverlayLayout = (source: IROverlayLayout): CanonicalOverlayLayout => ({
  ...source,
  ...resolveLayoutContainerBox(source),
  justifyItems: source.justifyItems ?? OverlayLayoutSchema.shape.justifyItems.parse(undefined),
  alignItems: source.alignItems ?? OverlayLayoutSchema.shape.alignItems.parse(undefined),
  children: (source.children ?? OverlayLayoutSchema.shape.children.parse(undefined)).map(item => ({
    ...item,
    margin: resolveBoxSpacing(item.margin, 0),
    placement:
      item.placement === undefined
        ? OverlayLayoutItemSchema.shape.placement.parse(undefined)
        : item.placement.kind === 'aligned'
          ? item.placement
          : {
              ...item.placement,
              anchor: {
                x:
                  item.placement.anchor?.x ??
                  OverlayLayoutItemSchema.shape.placement
                    .unwrap()
                    .options[1].shape.anchor.unwrap()
                    .shape.x.parse(undefined),
                y:
                  item.placement.anchor?.y ??
                  OverlayLayoutItemSchema.shape.placement
                    .unwrap()
                    .options[1].shape.anchor.unwrap()
                    .shape.y.parse(undefined),
              },
            },
    offset: {
      x: item.offset?.x ?? OverlayLayoutItemSchema.shape.offset.unwrap().shape.x.parse(undefined),
      y: item.offset?.y ?? OverlayLayoutItemSchema.shape.offset.unwrap().shape.y.parse(undefined),
    },
    sizeParticipation: item.sizeParticipation ?? OverlayLayoutItemSchema.shape.sizeParticipation.parse(undefined),
    zIndex: item.zIndex ?? OverlayLayoutItemSchema.shape.zIndex.parse(undefined),
  })),
});
