import type { LayoutRect } from '../_layout';
import { createLayoutArtifactItem } from '../_layout';
import type { PlacedOverlayItem } from './layout-state';
import { OverlayPlacementKind } from './schema';
import type { OverlayLayoutArtifact } from './schema';

/** 从最终放置记录投影 Overlay 的只读布局产物，不再测量子项 */
export const createOverlayLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
}: {
  placedBySource: ReadonlyArray<PlacedOverlayItem>;
  allocation: LayoutRect;
  content: LayoutRect;
}): OverlayLayoutArtifact => {
  const items = placedBySource.map(placed => {
    const base = createLayoutArtifactItem({
      key: placed.authored.key,
      sourceIndex: placed.sourceIndex,
      margin: placed.authored.margin,
      slotBounds: placed.slotBounds,
      result: placed.result,
      translation: placed.translation,
    });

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
    container: { allocationBounds: allocation, contentBounds: content },
    items,
  };
};
