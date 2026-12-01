import type { CanonicalOverlayLayout } from '../../resolve/overlay-layout';
import type { LayoutRect } from '../internal';
import {
  createLayoutArtifactAlignmentGuide,
  createLayoutArtifactContainer,
  createLayoutArtifactItem,
} from '../internal';
import { LayoutAlignment } from '../shared';
import { OverlayPlacementKind } from './constants';
import type { PlacedOverlayItem } from './layout-state';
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
    const usesBaseline =
      placed.authored.placement.kind === OverlayPlacementKind.Aligned &&
      (placed.alignment === LayoutAlignment.FirstBaseline || placed.alignment === LayoutAlignment.LastBaseline);
    return Object.freeze({
      ...createLayoutArtifactItem({
        key: placed.authored.key,
        sourceIndex: placed.sourceIndex,
        margin: placed.margin,
        slotBounds: placed.slotBounds,
        result: placed.result,
        translation: placed.translation,
        containerAllocation: allocation,
        overflow: node.overflow,
        ...(usesBaseline
          ? {
              alignmentGuide: createLayoutArtifactAlignmentGuide(placed.result, placed.translation, placed.alignment),
            }
          : {}),
      }),
      placement: placed.authored.placement.kind,
      sizeParticipation: placed.authored.sizeParticipation,
      zIndex: placed.authored.zIndex,
      ...(placed.authored.placement.kind === OverlayPlacementKind.Positioned
        ? {
            position: Object.freeze({
              target: Object.freeze({
                x: content.x + placed.authored.placement.at.x + placed.authored.offset.x,
                y: content.y + placed.authored.placement.at.y + placed.authored.offset.y,
              }),
              slotAnchor: Object.freeze({
                x: placed.slotBounds.x + placed.authored.placement.anchor.x * placed.slotBounds.width,
                y: placed.slotBounds.y + placed.authored.placement.anchor.y * placed.slotBounds.height,
              }),
            }),
          }
        : {}),
    });
  });

  return Object.freeze({
    kind: 'overlay',
    container: createLayoutArtifactContainer(allocation, content, items),
    items,
    paintOrder: paintOrder.map(sourceIndex => placedBySource[sourceIndex].authored.key),
  });
};
