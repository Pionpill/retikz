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

/** 已补齐默认锚点分量的叠放子项放置配置 */
export type CanonicalOverlayPlacement =
  | Exclude<DefinedOverlayPlacement, PositionedPlacement>
  | (Omit<PositionedPlacement, 'anchor'> & {
      /** 坐标定位时用于对准目标位置的完整二维归一化锚点 */
      anchor: Required<NonNullable<PositionedPlacement['anchor']>>;
    });

/** 已展开外边距并补齐定位模式、偏移与层级默认值的叠放子项配置 */
export type CanonicalOverlayLayoutItem = Omit<IROverlayLayoutItem, 'margin' | 'placement' | 'offset'> &
  Required<Pick<IROverlayLayoutItem, 'sizeParticipation' | 'zIndex'>> & {
    /** 展开为四边数值的子项外边距 */
    margin: LayoutInsets;
    /** 已确定放置模式并补齐默认锚点的定位配置 */
    placement: CanonicalOverlayPlacement;
    /** 已补齐水平与垂直分量的放置后偏移量 */
    offset: Required<NonNullable<IROverlayLayoutItem['offset']>>;
  };

/** 供叠放布局求解器直接消费的完整容器配置，所有省略字段均已补齐默认值 */
export type CanonicalOverlayLayout = Pick<IROverlayLayout, 'id' | 'key'> &
  Required<
    Omit<IROverlayLayout, keyof IRLayoutContainerBox | 'children' | 'id' | 'key' | 'paintOnly' | 'pointerEvents'>
  > &
  CanonicalLayoutContainerBox & {
    /** 按作者顺序排列的已解析叠放子项列表 */
    children: Array<CanonicalOverlayLayoutItem>;
  };

/**
 * 解析叠放布局输入节点，补齐容器盒模型、默认对齐方式以及各子项的定位模式、锚点、偏移、尺寸参与策略与堆叠层级
 * @param source 叠放布局的原始输入节点
 * @returns 字段完整、可供叠放布局管线直接求解的容器配置
 */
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
