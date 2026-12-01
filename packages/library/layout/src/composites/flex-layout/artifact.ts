import { RetikzLayoutError, RetikzLayoutErrorCode } from '../../errors';
import type { CanonicalFlexLayout } from '../../resolve/flex-layout';
import type { LayoutRect } from '../internal';
import {
  appendLayoutSpacing,
  appendLayoutSpacingInterval,
  createLayoutArtifactAlignmentGuide,
  createLayoutArtifactContainer,
  createLayoutArtifactItem,
  sortLayoutSpacing,
} from '../internal';
import { rectAxis } from '../internal';
import type { LayoutSpacingArtifact } from '../shared';
import { LayoutAlignment, LayoutSpacingKind } from '../shared';
import type { PhysicalAxis, MeasuredFlexItem, FlexLineState, PlacedFlexItem } from './layout-state';
import type { FlexLayoutArtifact } from './types';

/** 从最终放置记录投影 Flex 的只读布局产物，不再测量子项 */
export const createFlexLayoutArtifact = ({
  placedBySource,
  allocation,
  content,
  node,
  measured,
  axes,
  lineStates,
  mainContent,
  crossContent,
  mainGap,
  crossGap,
}: {
  placedBySource: ReadonlyArray<PlacedFlexItem | undefined>;
  allocation: LayoutRect;
  content: LayoutRect;
  node: CanonicalFlexLayout;
  measured: ReadonlyArray<MeasuredFlexItem>;
  axes: Readonly<{ main: PhysicalAxis; cross: PhysicalAxis }>;
  lineStates: ReadonlyArray<FlexLineState>;
  mainContent: ReturnType<typeof rectAxis>;
  crossContent: ReturnType<typeof rectAxis>;
  mainGap: number;
  crossGap: number;
}): FlexLayoutArtifact => {
  const physicalLines = [...lineStates].sort(
    (first, second) => first.crossStart - second.crossStart || lineStates.indexOf(first) - lineStates.indexOf(second),
  );
  const lineIndexBySource = new Map<number, number>();
  physicalLines.forEach((line, lineIndex) =>
    line.itemIndexes.forEach(sourceIndex => lineIndexBySource.set(sourceIndex, lineIndex)),
  );

  const items = placedBySource.map((placed, sourceIndex) => {
    if (placed === undefined) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.PipelineInvariant,
        message: 'FlexLayout failed to artifact an authored item',
        details: { layout: 'flex', phase: 'artifact' },
      });
    }

    const authored = measured[sourceIndex].authored;
    const alignmentGuide =
      placed.alignment === LayoutAlignment.FirstBaseline || placed.alignment === LayoutAlignment.LastBaseline
        ? createLayoutArtifactAlignmentGuide(placed.result, placed.translation, placed.alignment, axes.cross)
        : undefined;

    return Object.freeze({
      ...createLayoutArtifactItem({
        key: authored.key,
        sourceIndex,
        margin: placed.margin,
        slotBounds: placed.slotBounds,
        result: placed.result,
        translation: placed.translation,
        containerAllocation: allocation,
        overflow: node.overflow,
        ...(alignmentGuide === undefined ? {} : { alignmentGuide }),
      }),
      line: lineIndexBySource.get(sourceIndex) ?? 0,
    });
  });

  const lines = physicalLines.map((line, index) =>
    Object.freeze({
      index,
      itemKeys: line.itemIndexes.map(sourceIndex => measured[sourceIndex].authored.key),
      mainAxis: axes.main,
      mainStart: mainContent.start,
      mainSize: mainContent.size,
      crossStart: line.crossStart,
      crossSize: line.finalCrossSize,
    }),
  );

  const spacing: Array<LayoutSpacingArtifact> = [];

  for (const line of physicalLines) {
    const outer = line.itemIndexes
      .map(sourceIndex => rectAxis(items[sourceIndex].marginBounds, axes.main))
      .sort((first, second) => first.start - second.start || first.size - second.size);
    if (outer.length === 0) continue;

    appendLayoutSpacing(spacing, {
      kind: LayoutSpacingKind.Distributed,
      axis: axes.main,
      mainStart: mainContent.start,
      mainSize: outer[0].start - mainContent.start,
      crossStart: line.crossStart,
      crossSize: line.finalCrossSize,
    });

    for (let index = 1; index < outer.length; index += 1) {
      const previous = outer[index - 1];
      appendLayoutSpacingInterval(spacing, {
        axis: axes.main,
        start: previous.start + previous.size,
        end: outer[index].start,
        gap: mainGap,
        crossStart: line.crossStart,
        crossSize: line.finalCrossSize,
      });
    }

    const last = outer.at(-1)!;
    appendLayoutSpacing(spacing, {
      kind: LayoutSpacingKind.Distributed,
      axis: axes.main,
      mainStart: last.start + last.size,
      mainSize: mainContent.start + mainContent.size - last.start - last.size,
      crossStart: line.crossStart,
      crossSize: line.finalCrossSize,
    });
  }

  if (physicalLines.length > 0) {
    appendLayoutSpacing(spacing, {
      kind: LayoutSpacingKind.Distributed,
      axis: axes.cross,
      mainStart: crossContent.start,
      mainSize: physicalLines[0].crossStart - crossContent.start,
      crossStart: mainContent.start,
      crossSize: mainContent.size,
    });

    for (let index = 1; index < physicalLines.length; index += 1) {
      const previous = physicalLines[index - 1];
      appendLayoutSpacingInterval(spacing, {
        axis: axes.cross,
        start: previous.crossStart + previous.finalCrossSize,
        end: physicalLines[index].crossStart,
        gap: crossGap,
        crossStart: mainContent.start,
        crossSize: mainContent.size,
      });
    }

    const last = physicalLines.at(-1)!;
    appendLayoutSpacing(spacing, {
      kind: LayoutSpacingKind.Distributed,
      axis: axes.cross,
      mainStart: last.crossStart + last.finalCrossSize,
      mainSize: crossContent.start + crossContent.size - last.crossStart - last.finalCrossSize,
      crossStart: mainContent.start,
      crossSize: mainContent.size,
    });
  }

  return Object.freeze({
    kind: 'flex',
    container: createLayoutArtifactContainer(allocation, content, items),
    items,
    lines,
    spacing: sortLayoutSpacing(spacing),
  });
};
