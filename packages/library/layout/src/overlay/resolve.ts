import { resolveBoxSpacing } from '@retikz/core';

import type { CanonicalLayoutContainerBox, IRLayoutContainerBox, LayoutInsets } from '../_layout';
import { resolveLayoutContainerBox } from '../_layout';
import { OverlayLayoutItemSchema, OverlayLayoutSchema, OverlayPlacementSchema } from './schema';
import type { IROverlayLayout, IROverlayLayoutItem, IROverlayPlacement } from './schema';

const DEFAULT_OVERLAY_JUSTIFY_ITEMS = OverlayLayoutSchema.shape.justifyItems.parse(undefined);
const DEFAULT_OVERLAY_ALIGN_ITEMS = OverlayLayoutSchema.shape.alignItems.parse(undefined);
const DEFAULT_OVERLAY_PLACEMENT = OverlayPlacementSchema.parse(undefined);
const DEFAULT_OVERLAY_ANCHOR = OverlayLayoutItemSchema.options[1].shape.placement.shape.anchor.parse(undefined);
const DEFAULT_OVERLAY_ITEM_FIELDS = OverlayLayoutItemSchema.options[0].shape;
const DEFAULT_OVERLAY_OFFSET = DEFAULT_OVERLAY_ITEM_FIELDS.offset.parse(undefined);
const DEFAULT_OVERLAY_SIZE_PARTICIPATION = DEFAULT_OVERLAY_ITEM_FIELDS.sizeParticipation.parse(undefined);
const DEFAULT_OVERLAY_Z_INDEX = DEFAULT_OVERLAY_ITEM_FIELDS.zIndex.parse(undefined);

type DefinedOverlayPlacement = NonNullable<IROverlayPlacement>;
type PositionedPlacement = Extract<DefinedOverlayPlacement, { kind: 'positioned' }>;

/** 已展开定位锚点的 Overlay 放置配置 */
export type CanonicalOverlayPlacement =
  | Exclude<DefinedOverlayPlacement, PositionedPlacement>
  | (Omit<PositionedPlacement, 'anchor'> & {
      /** 坐标放置时用于匹配目标位置的完整二维锚点 */
      anchor: Required<NonNullable<PositionedPlacement['anchor']>>;
    });

/** 已确定定位、偏移及堆叠的 Overlay 子项 */
export type CanonicalOverlayLayoutItem = Omit<IROverlayLayoutItem, 'margin' | 'placement' | 'offset'> &
  Required<Pick<IROverlayLayoutItem, 'sizeParticipation' | 'zIndex'>> & {
    /** 已展开为四边数值的子项外边距 */
    margin: LayoutInsets;
    /** 已确定判别分支及默认值的放置策略 */
    placement: CanonicalOverlayPlacement;
    /** 已补齐水平与垂直分量的放置偏移 */
    offset: Required<NonNullable<IROverlayLayoutItem['offset']>>;
  };

/** Overlay 求解器消费的完整容器配置 */
export type CanonicalOverlayLayout = Pick<IROverlayLayout, 'id' | 'key'> &
  Required<
    Omit<IROverlayLayout, keyof IRLayoutContainerBox | 'children' | 'id' | 'key' | 'paintOnly' | 'pointerEvents'>
  > &
  CanonicalLayoutContainerBox & {
    /** 按作者顺序排列的已解析 Overlay 子项 */
    children: Array<CanonicalOverlayLayoutItem>;
  };

/** 在测量前确定 Overlay 容器、定位简写与堆叠配置 */
export const resolveOverlayLayout = (source: IROverlayLayout): CanonicalOverlayLayout => ({
  ...source,
  ...resolveLayoutContainerBox(source),
  justifyItems: source.justifyItems ?? DEFAULT_OVERLAY_JUSTIFY_ITEMS,
  alignItems: source.alignItems ?? DEFAULT_OVERLAY_ALIGN_ITEMS,
  children: (source.children ?? []).map(item => ({
    ...item,
    margin: resolveBoxSpacing(item.margin, 0),
    placement:
      item.placement === undefined
        ? DEFAULT_OVERLAY_PLACEMENT
        : item.placement.kind === 'aligned'
          ? item.placement
          : {
              ...item.placement,
              anchor: {
                x: item.placement.anchor?.x ?? DEFAULT_OVERLAY_ANCHOR.x,
                y: item.placement.anchor?.y ?? DEFAULT_OVERLAY_ANCHOR.y,
              },
            },
    offset: {
      x: item.offset?.x ?? DEFAULT_OVERLAY_OFFSET.x,
      y: item.offset?.y ?? DEFAULT_OVERLAY_OFFSET.y,
    },
    sizeParticipation: item.sizeParticipation ?? DEFAULT_OVERLAY_SIZE_PARTICIPATION,
    zIndex: item.zIndex ?? DEFAULT_OVERLAY_Z_INDEX,
  })),
});
