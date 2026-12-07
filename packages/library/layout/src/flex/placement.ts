import type { CompositeCompileContext, LayoutChildResult, LayoutProposal } from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName } from '@retikz/core';

import { RetikzLayoutError, RetikzLayoutErrorCode } from '../errors';
import type { LayoutAxisSpan, LayoutRect } from '../shared';
import {
  LayoutAlignment,
  alignAllocationInSlot,
  exactAxisProposal,
  findAlignmentGuidePosition,
  rectAxis,
  requiredSourceChildProbe,
  resolveSpaceDistribution,
  structuralGuideOffsetOf,
} from '../shared';
import { FlexLayoutDirection } from './constants';
import { resolveFlexItemCrossSlotStart } from './engine';
import type { FlexAxes, FlexLineState, MeasuredFlexItem, PlacedFlexItem } from './layout-state';
import { crossMarginsOf, mainMarginsOf, physicalProposal, slotSizeOn } from './measurement';
import type { CanonicalFlexLayout } from './resolve';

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
  axes: FlexAxes;
  mainContent: LayoutAxisSpan;
  mainGap: number;
  crossResults: ReadonlyArray<{ full?: LayoutChildResult }>;
  crossProposalFor: (sourceIndex: number) => LayoutProposal;
}): Array<PlacedFlexItem> => {
  const placedSlots: Array<PlacedFlexItem | undefined> = Array.from({ length: measured.length });
  const mainReverse =
    node.direction === FlexLayoutDirection.RowReverse || node.direction === FlexLayoutDirection.ColumnReverse;

  for (const line of lineStates) {
    const mainDistribution = resolveSpaceDistribution(node.justifyContent, line.mainRemaining, line.itemIndexes.length);
    let mainCursor = mainReverse
      ? mainContent.start + mainContent.size - mainDistribution.leading
      : mainContent.start + mainDistribution.leading;

    for (let lineIndex = 0; lineIndex < line.itemIndexes.length; lineIndex += 1) {
      const sourceIndex = line.itemIndexes[lineIndex];
      const item = measured[sourceIndex];
      const mainMargins = mainMarginsOf(item.authored.margin, node.direction);
      const crossMargins = crossMarginsOf(item.authored.margin, axes.cross);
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
        finalResult = requiredSourceChildProbe(
          context,
          item.sourceIndex,
          physicalProposal(axes.main, exactAxisProposal(mainSlot), exactAxisProposal(itemCrossSlot)),
        );
      } else {
        finalResult =
          crossResults[sourceIndex].full ??
          requiredSourceChildProbe(context, item.sourceIndex, crossProposalFor(sourceIndex));
      }

      const crossSlotSize = slotSizeOn(finalResult, axes.cross);
      const guideName =
        alignment === LayoutAlignment.LastBaseline
          ? BuiltinLayoutAlignmentGuideName.LastBaseline
          : BuiltinLayoutAlignmentGuideName.FirstBaseline;
      const guideOffset = structuralGuideOffsetOf(finalResult, axes.cross, guideName).offset;
      const crossSlotStart = resolveFlexItemCrossSlotStart(line, crossSlotSize, crossMargins, alignment, guideOffset);

      const physicalSlot: LayoutRect =
        axes.main === 'x'
          ? { x: mainSlotStart, y: crossSlotStart, width: mainSlot, height: crossSlotSize }
          : { x: crossSlotStart, y: mainSlotStart, width: crossSlotSize, height: mainSlot };

      const mainTranslation = mainSlotStart - rectAxis(finalResult.allocationBounds, axes.main).start;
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
        const source = findAlignmentGuidePosition(finalResult, axes.cross, baselineName).position;
        crossTranslation = target - source;
      } else {
        crossTranslation = alignAllocationInSlot(physicalSlot, finalResult.allocationBounds, axes.cross, alignment);
      }

      const translation =
        axes.main === 'x' ? { x: mainTranslation, y: crossTranslation } : { x: crossTranslation, y: mainTranslation };
      placedSlots[sourceIndex] = {
        sourceIndex,
        margin: item.authored.margin,
        slotBounds: physicalSlot,
        result: finalResult,
        translation,
        alignment,
      };
    }
  }

  return placedSlots.map(placed => {
    if (placed === undefined) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.PipelineInvariant,
        message: 'FlexLayout failed to place an authored item',
        details: { layout: 'flex', phase: 'placement' },
      });
    }

    return placed;
  });
};
