import type { CompositeCompileContext, LayoutChildResult, LayoutProposal } from '@retikz/core';
import { BuiltinLayoutAlignmentGuideName } from '@retikz/core';

import type { LayoutAxisSpan, LayoutRect } from '../_layout';
import {
  LayoutAlignment,
  LayoutAlignmentWithBaseline,
  alignAllocationInSlot,
  exactAxisProposal,
  findAlignmentGuidePosition,
  rectAxis,
  requiredSourceChildProbe,
  resolveSpaceDistribution,
  structuralGuideOffsetOf,
} from '../_layout';
import { RetikzLayoutError, RetikzLayoutErrorCode } from '../errors';
import { resolveFlexItemCrossSlotStart } from './engine';
import type { FlexAxes, FlexLineState, MeasuredFlexItem, PlacedFlexItem } from './layout-state';
import { crossMarginsOf, mainMarginsOf, physicalProposal, slotSizeOn } from './measurement';
import type { CanonicalFlexLayout } from './resolve';
import { FlexLayoutDirection } from './schema';

/**
 * 依据已确定的行分布与槽位尺寸完成所有 Flex 子项的最终测量与坐标定位
 * @description 逐行按 `justifyContent` 与主轴排布方向计算各子项的主轴位置，并结合交叉轴对齐或基线参考线求得最终平移量
 * @returns 按原始输入顺序排列的已定位子项列表
 * @throws {RetikzLayoutError} 当存在未落入任何行的子项导致管线不变量被破坏时抛出 `RetikzLayoutErrorCode.PipelineInvariant`
 */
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
  /** 当前复合组件的编译上下文 */
  context: CompositeCompileContext;
  /** 已补全默认值的 Flex 容器配置 */
  node: CanonicalFlexLayout;
  /** 按原始输入顺序排列的已测量子项列表 */
  measured: ReadonlyArray<MeasuredFlexItem>;
  /** 已确定主轴槽位与交叉轴位置的行状态列表 */
  lineStates: ReadonlyArray<FlexLineState>;
  /** 主轴与交叉轴对应的物理坐标轴 */
  axes: FlexAxes;
  /** 容器内容区在主轴上的起始位置与可用长度 */
  mainContent: LayoutAxisSpan;
  /** 同一行相邻子项之间的固定主轴间距 */
  mainGap: number;
  /** 交叉轴测量阶段缓存的子项完整布局结果 */
  crossResults: ReadonlyArray<{ full?: LayoutChildResult }>;
  /** 为指定原始索引子项生成交叉轴测量提案的工厂函数 */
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
        alignment === LayoutAlignmentWithBaseline.LastBaseline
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
      if (
        alignment === LayoutAlignmentWithBaseline.FirstBaseline ||
        alignment === LayoutAlignmentWithBaseline.LastBaseline
      ) {
        const baselineName =
          alignment === LayoutAlignmentWithBaseline.FirstBaseline
            ? BuiltinLayoutAlignmentGuideName.FirstBaseline
            : BuiltinLayoutAlignmentGuideName.LastBaseline;
        const target =
          line.crossStart +
          (alignment === LayoutAlignmentWithBaseline.FirstBaseline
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
