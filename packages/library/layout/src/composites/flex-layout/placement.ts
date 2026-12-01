import type { LayoutChildResult, CompositeCompileContext, LayoutProposal } from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName } from '@retikz/core';

import type { CanonicalFlexLayout } from '../../resolve/flex-layout';
import type { LayoutRect } from '../internal';
import { alignAllocationInSlot, resolveFlexItemCrossSlotStart, resolveFlexSpaceDistribution } from '../internal';
import type { rectAxis } from '../internal';
import { LayoutAlignment } from '../shared';
import type { MeasuredFlexItem, FlexLineState, PlacedFlexItem } from './layout-state';
import type { axesOf } from './measurement';
import {
  slotSizeOn,
  allocationStartOn,
  physicalProposal,
  exactProposal,
  mainMarginsOf,
  requiredProbe,
  structuralGuideOffset,
  crossMarginsOf,
  isMainReverse,
} from './measurement';

/** 按已分配的行与槽位进行最终试算，保留原始输入顺序 */
export const placeFlexItems = ({
  context,
  node,
  measured,
  lineStates,
  axes,
  mainContent,
  mainGap,
  crossResults,
  crossProposalFor,
}: {
  context: CompositeCompileContext;
  node: CanonicalFlexLayout;
  measured: ReadonlyArray<MeasuredFlexItem>;
  lineStates: ReadonlyArray<FlexLineState>;
  axes: ReturnType<typeof axesOf>;
  mainContent: ReturnType<typeof rectAxis>;
  mainGap: number;
  crossResults: ReadonlyArray<{ full?: LayoutChildResult }>;
  crossProposalFor: (sourceIndex: number) => LayoutProposal;
}) => {
  const placedBySource: Array<PlacedFlexItem | undefined> = Array.from({ length: measured.length });

  for (const line of lineStates) {
    const mainDistribution = resolveFlexSpaceDistribution(
      node.justifyContent,
      line.mainRemaining,
      line.itemIndexes.length,
    );
    const mainReverse = isMainReverse(node.direction);
    let mainCursor = mainReverse
      ? mainContent.start + mainContent.size - mainDistribution.leading
      : mainContent.start + mainDistribution.leading;

    for (let lineIndex = 0; lineIndex < line.itemIndexes.length; lineIndex += 1) {
      const sourceIndex = line.itemIndexes[lineIndex];
      const item = measured[sourceIndex];
      const mainMargins = mainMarginsOf(item.margin, node.direction);
      const crossMargins = crossMarginsOf(item.margin, axes.cross);
      const mainSlot = line.mainSlots[lineIndex];
      let mainSlotStart: number;
      if (mainReverse) {
        mainCursor -= mainMargins.start;
        mainCursor -= mainSlot;
        mainSlotStart = mainCursor;
        mainCursor -= mainMargins.end + mainGap + mainDistribution.between;
      } else {
        mainCursor += mainMargins.start;
        mainSlotStart = mainCursor;
        mainCursor += mainSlot + mainMargins.end + mainGap + mainDistribution.between;
      }

      const alignment = item.authored.alignSelf ?? node.alignItems;
      let finalResult: LayoutChildResult;
      if (alignment === LayoutAlignment.Stretch) {
        const itemCrossSlot = Math.max(0, line.finalCrossSize - crossMargins.start - crossMargins.end);
        finalResult = requiredProbe(
          context,
          item.sourceIndex,
          physicalProposal(axes.main, exactProposal(mainSlot), exactProposal(itemCrossSlot)),
        );
      } else {
        finalResult =
          crossResults[sourceIndex].full ?? requiredProbe(context, item.sourceIndex, crossProposalFor(sourceIndex));
      }

      const crossSlotSize = slotSizeOn(finalResult, axes.cross);
      const guideName =
        alignment === LayoutAlignment.LastBaseline
          ? BuiltinLayoutAlignmentGuideName.LastBaseline
          : BuiltinLayoutAlignmentGuideName.FirstBaseline;
      const guideOffset = structuralGuideOffset(finalResult, axes.cross, guideName).offset;
      const crossSlotStart = resolveFlexItemCrossSlotStart(line, crossSlotSize, crossMargins, alignment, guideOffset);

      const physicalSlot: LayoutRect =
        axes.main === 'x'
          ? { x: mainSlotStart, y: crossSlotStart, width: mainSlot, height: crossSlotSize }
          : { x: crossSlotStart, y: mainSlotStart, width: crossSlotSize, height: mainSlot };

      const mainTranslation = mainSlotStart - allocationStartOn(finalResult, axes.main);
      let crossTranslation: number;
      if (alignment === LayoutAlignment.FirstBaseline || alignment === LayoutAlignment.LastBaseline) {
        const baselineName =
          alignment === LayoutAlignment.FirstBaseline
            ? BuiltinLayoutAlignmentGuideName.FirstBaseline
            : BuiltinLayoutAlignmentGuideName.LastBaseline;
        const target =
          line.crossStart +
          (alignment === LayoutAlignment.FirstBaseline
            ? (line.firstTarget ?? 0)
            : (line.lastTarget ?? line.finalCrossSize));
        const guide = finalResult.alignmentGuides?.find(
          value => value.dimension === axes.cross && value.name === baselineName,
        );
        const source =
          guide?.position ??
          (alignment === LayoutAlignment.FirstBaseline
            ? allocationStartOn(finalResult, axes.cross)
            : allocationStartOn(finalResult, axes.cross) +
              (axes.cross === 'x' ? finalResult.allocationBounds.width : finalResult.allocationBounds.height));
        crossTranslation = target - source;
      } else {
        crossTranslation = alignAllocationInSlot(physicalSlot, finalResult.allocationBounds, axes.cross, alignment);
      }

      const translation =
        axes.main === 'x' ? { x: mainTranslation, y: crossTranslation } : { x: crossTranslation, y: mainTranslation };
      placedBySource[sourceIndex] = Object.freeze({
        sourceIndex,
        margin: item.margin,
        slotBounds: Object.freeze(physicalSlot),
        result: finalResult,
        translation: Object.freeze(translation),
        alignment,
      });
    }
  }

  return placedBySource;
};
