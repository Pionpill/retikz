import type { LayoutRect } from '../shared';
import {
  LayoutAlignment,
  createLayoutArtifactAlignmentGuide,
  createLayoutArtifactContainer,
  createLayoutArtifactItem,
} from '../shared';
import { OverlayPlacementKind } from './constants';
import type { PlacedOverlayItem } from './layout-state';
import type { CanonicalOverlayLayout } from './resolve';
import type { OverlayLayoutArtifact } from './types';

/** 从最终放置记录投影 Overlay 的只读布局产物，不再测量子项 */
export const createOverlayLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
  node,
  paintOrder,
}: {
  placedBySource: ReadonlyArray<PlacedOverlayItem>;
  allocation: LayoutRect;
  content: LayoutRect;
  node: CanonicalOverlayLayout;
  paintOrder: ReadonlyArray<number>;
}): OverlayLayoutArtifact => {
  const items = placedBySource.map(placed => {
    const alignmentGuide =
      placed.authored.placement.kind === OverlayPlacementKind.Aligned &&
      (placed.alignment === LayoutAlignment.FirstBaseline || placed.alignment === LayoutAlignment.LastBaseline)
        ? createLayoutArtifactAlignmentGuide(placed.result, placed.translation, placed.alignment)
        : undefined;
    const base = {
      ...createLayoutArtifactItem({
        key: placed.authored.key,
        sourceIndex: placed.sourceIndex,
        margin: placed.authored.margin,
        slotBounds: placed.slotBounds,
        result: placed.result,
        translation: placed.translation,
        containerAllocation: allocation,
        overflow: node.overflow,
        ...(alignmentGuide === undefined ? {} : { alignmentGuide }),
      }),
      sizeParticipation: placed.authored.sizeParticipation,
      zIndex: placed.authored.zIndex,
    };

    if (placed.authored.placement.kind === OverlayPlacementKind.Positioned) {
      return {
        ...base,
        placement: OverlayPlacementKind.Positioned,
        position: {
          target: {
            x: content.x + placed.authored.placement.at.x + placed.authored.offset.x,
            y: content.y + placed.authored.placement.at.y + placed.authored.offset.y,
          },
          slotAnchor: {
            x: placed.slotBounds.x + placed.authored.placement.anchor.x * placed.slotBounds.width,
            y: placed.slotBounds.y + placed.authored.placement.anchor.y * placed.slotBounds.height,
          },
        },
      };
    }

    return {
      ...base,
      placement: OverlayPlacementKind.Aligned,
    };
  });

  return {
    kind: 'overlay',
    container: createLayoutArtifactContainer(allocation, content, items),
    items,
    paintOrder: paintOrder.map(sourceIndex => placedBySource[sourceIndex].authored.key),
  };
};
