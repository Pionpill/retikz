import type { LayoutIntrinsicMode } from '@retikz/core';

import type { LayoutRect } from '../_layout';
import { LayoutAlignment, alignedSlotStart, compensatedLayoutSum } from '../_layout';
import { RetikzLayoutError, RetikzLayoutErrorCode } from '../errors';
import type { FlexMainItem } from '../flex';
import {
  formFlexLines,
  resolveFlexLineMainProfile,
  resolveFlexLinesCrossProfile,
  resolveFlexLinesMainProfile,
} from '../flex';
import type {
  PairedFlowDirection,
  PairedFlowItem,
  PairedFlowLine,
  PairedFlowOptions,
  PairedFlowPlan,
  PairedFlowSlot,
} from './types';

type PairProfile = {
  width: number;
  height: number;
  primaryWidth: number;
  secondaryWidth: number;
  hasSecondary: boolean;
};

type ItemPairProfiles = {
  minimum: PairProfile;
  natural: PairProfile;
};

const assertFiniteNonNegative = (value: number, label: string): number => {
  if (!Number.isFinite(value) || value < 0) {
    throw new RetikzLayoutError({
      code: RetikzLayoutErrorCode.GeometryInvalid,
      message: `Paired flow ${label} must be finite and non-negative`,
      details: { label, value },
    });
  }

  return value;
};

const validatePairedFlowOptions = (options: PairedFlowOptions): void => {
  assertFiniteNonNegative(options.pairGap, 'pair gap');
  assertFiniteNonNegative(options.gap.column, 'column gap');
  assertFiniteNonNegative(options.gap.row, 'row gap');
  if (options.availableMainSize !== undefined) {
    assertFiniteNonNegative(options.availableMainSize, 'available main size');
  }
};

const pairProfileOf = (item: PairedFlowItem, pairGap: number, mode: LayoutIntrinsicMode): PairProfile => {
  const primary = item.primary[mode];
  const primaryWidth = assertFiniteNonNegative(primary.width, 'primary width');
  const primaryHeight = assertFiniteNonNegative(primary.height, 'primary height');
  const secondary = item.secondary?.[mode];
  if (secondary === undefined) {
    return {
      width: primaryWidth,
      height: primaryHeight,
      primaryWidth,
      secondaryWidth: 0,
      hasSecondary: false,
    };
  }

  const secondaryWidth = assertFiniteNonNegative(secondary.width, 'secondary width');
  const secondaryHeight = assertFiniteNonNegative(secondary.height, 'secondary height');

  return {
    width: compensatedLayoutSum([primaryWidth, pairGap, secondaryWidth]),
    height: Math.max(primaryHeight, secondaryHeight),
    primaryWidth,
    secondaryWidth,
    hasSecondary: true,
  };
};

const buildItemPairProfiles = (items: ReadonlyArray<PairedFlowItem>, pairGap: number): Array<ItemPairProfiles> =>
  items.map(item => ({
    minimum: pairProfileOf(item, pairGap, 'minimum'),
    natural: pairProfileOf(item, pairGap, 'natural'),
  }));

const mainItemsOf = (
  items: ReadonlyArray<PairedFlowItem>,
  profiles: ReadonlyArray<ItemPairProfiles>,
  direction: PairedFlowDirection,
): Array<FlexMainItem> =>
  items.map((item, sourceIndex) => {
    const { minimum, natural } = profiles[sourceIndex];
    const mainMinimum = direction === 'horizontal' ? minimum.width : minimum.height;
    const mainNatural = direction === 'horizontal' ? natural.width : natural.height;

    return {
      key: item.key,
      sourceIndex,
      flexBaseSlot: mainNatural,
      min: mainMinimum,
      grow: 0,
      shrink: 0,
      marginStart: 0,
      marginEnd: 0,
    };
  });

const lineCrossProfileOf = (
  profiles: ReadonlyArray<ItemPairProfiles>,
  indexes: ReadonlyArray<number>,
  direction: PairedFlowDirection,
  pairGap: number,
  mode: LayoutIntrinsicMode,
): { size: number; primaryTrackSize: number } => {
  if (direction === 'horizontal') {
    let size = 0;
    for (const index of indexes) {
      size = Math.max(size, profiles[index][mode].height);
    }

    return { size, primaryTrackSize: 0 };
  }

  let primaryTrackSize = 0;
  let secondaryTrackSize = 0;
  let hasSecondary = false;
  for (const index of indexes) {
    const profile = profiles[index][mode];
    primaryTrackSize = Math.max(primaryTrackSize, profile.primaryWidth);
    if (profile.hasSecondary) {
      hasSecondary = true;
      secondaryTrackSize = Math.max(secondaryTrackSize, profile.secondaryWidth);
    }
  }

  return {
    size: hasSecondary ? compensatedLayoutSum([primaryTrackSize, pairGap, secondaryTrackSize]) : primaryTrackSize,
    primaryTrackSize,
  };
};

const profileLine = (
  profiles: ReadonlyArray<ItemPairProfiles>,
  mainItems: ReadonlyArray<FlexMainItem>,
  indexes: ReadonlyArray<number>,
  options: PairedFlowOptions,
): PairedFlowLine => {
  const mainGap = options.direction === 'horizontal' ? options.gap.column : options.gap.row;
  const minimumCross = lineCrossProfileOf(profiles, indexes, options.direction, options.pairGap, 'minimum');
  const naturalCross = lineCrossProfileOf(profiles, indexes, options.direction, options.pairGap, 'natural');
  const mainProfile = resolveFlexLineMainProfile(mainItems, indexes, mainGap);

  return {
    itemIndexes: indexes,
    minimumMainSize: mainProfile.minimum,
    naturalMainSize: mainProfile.natural,
    minimumCrossSize: minimumCross.size,
    naturalCrossSize: naturalCross.size,
    primaryTrackSize: naturalCross.primaryTrackSize,
  };
};

/** 将 paired flow 的纯分配结果平移到新的结构 origin */
export const translatePairedFlowPlan = (
  plan: PairedFlowPlan,
  origin: Readonly<{ x: number; y: number }>,
): PairedFlowPlan => {
  const translation = {
    x: origin.x - plan.bounds.x,
    y: origin.y - plan.bounds.y,
  };
  const translate = (rect: LayoutRect): LayoutRect => ({
    x: rect.x + translation.x,
    y: rect.y + translation.y,
    width: rect.width,
    height: rect.height,
  });
  const slots = plan.slots.map((slot): PairedFlowSlot => ({
    sourceIndex: slot.sourceIndex,
    primary: translate(slot.primary),
    secondary: slot.secondary === null ? null : translate(slot.secondary),
  }));

  return {
    ...plan,
    bounds: translate(plan.bounds),
    slots,
  };
};

/** 读取 paired flow 在未确定换行预算前的主轴 minimum/natural profile */
export const resolvePairedFlowIntrinsicMainProfile = (
  options: PairedFlowOptions & Readonly<{ items: ReadonlyArray<PairedFlowItem> }>,
): Readonly<{ minimum: number; natural: number }> => {
  validatePairedFlowOptions(options);

  const mainGap = options.direction === 'horizontal' ? options.gap.column : options.gap.row;
  const profiles = buildItemPairProfiles(options.items, options.pairGap);
  const mainItems = mainItemsOf(options.items, profiles, options.direction);
  const indexes = options.items.map((_, index) => index);
  const unwrapped = resolveFlexLineMainProfile(mainItems, indexes, mainGap);
  if (options.wrap === 'nowrap' || indexes.length === 0) return unwrapped;

  return {
    minimum: Math.max(...indexes.map(index => resolveFlexLineMainProfile(mainItems, [index], 0).minimum)),
    natural: unwrapped.natural,
  };
};

/** 使用 Flex line formation 与双轨对齐解析两段式顺序流 */
export const resolvePairedFlowPlan = (
  options: PairedFlowOptions & Readonly<{ items: ReadonlyArray<PairedFlowItem> }>,
): PairedFlowPlan => {
  validatePairedFlowOptions(options);

  const origin = options.origin ?? { x: 0, y: 0 };
  const mainGap = options.direction === 'horizontal' ? options.gap.column : options.gap.row;
  const profiles = buildItemPairProfiles(options.items, options.pairGap);
  const mainItems = mainItemsOf(options.items, profiles, options.direction);
  const primaryAlignment = options.primaryAlignment ?? LayoutAlignment.Start;
  const secondaryAlignmentBasis = options.secondaryAlignmentBasis ?? 'primary';
  const lineIndexes = formFlexLines(mainItems, {
    wrap: options.wrap,
    gap: mainGap,
    ...(options.availableMainSize === undefined ? {} : { availableMainSize: options.availableMainSize }),
  });
  const lines = lineIndexes.map(indexes => profileLine(profiles, mainItems, indexes, options));
  const slots: Array<PairedFlowSlot> = Array.from({ length: options.items.length });

  if (options.direction === 'horizontal') {
    let rowY = origin.y;

    for (const line of lines) {
      let itemX = origin.x;

      for (const sourceIndex of line.itemIndexes) {
        const item = options.items[sourceIndex];
        const primary = item.primary.natural;
        const secondary = item.secondary?.natural;
        const pair = profiles[sourceIndex].natural;
        const primarySlot = {
          x: itemX,
          y: alignedSlotStart(rowY, pair.height, primary.height, primaryAlignment),
          width: primary.width,
          height: primary.height,
        };
        const secondarySlot =
          secondary === undefined
            ? null
            : {
                x: itemX + pair.primaryWidth + options.pairGap,
                y: alignedSlotStart(
                  rowY,
                  secondaryAlignmentBasis === 'pair' ? pair.height : primary.height,
                  secondary.height,
                  options.secondaryAlignment,
                ),
                width: secondary.width,
                height: secondary.height,
              };
        slots[sourceIndex] = { sourceIndex, primary: primarySlot, secondary: secondarySlot };
        itemX += pair.width + mainGap;
      }

      rowY += line.naturalCrossSize + options.gap.row;
    }
  } else {
    let columnX = origin.x;

    for (const line of lines) {
      let itemY = origin.y;

      for (const sourceIndex of line.itemIndexes) {
        const item = options.items[sourceIndex];
        const primary = item.primary.natural;
        const secondary = item.secondary?.natural;
        const pair = profiles[sourceIndex].natural;
        const primarySlot = {
          x: columnX,
          y: alignedSlotStart(itemY, pair.height, primary.height, primaryAlignment),
          width: line.primaryTrackSize,
          height: primary.height,
        };
        const secondarySlot =
          secondary === undefined
            ? null
            : {
                x: columnX + line.primaryTrackSize + options.pairGap,
                y: alignedSlotStart(
                  itemY,
                  secondaryAlignmentBasis === 'pair' ? pair.height : primary.height,
                  secondary.height,
                  options.secondaryAlignment,
                ),
                width: secondary.width,
                height: secondary.height,
              };
        slots[sourceIndex] = { sourceIndex, primary: primarySlot, secondary: secondarySlot };
        itemY += pair.height + options.gap.row;
      }

      columnX += line.naturalCrossSize + options.gap.column;
    }
  }

  const mainProfile = resolveFlexLinesMainProfile(
    lines.map(line => ({ minimum: line.minimumMainSize, natural: line.naturalMainSize })),
  );
  const crossGap = options.direction === 'horizontal' ? options.gap.row : options.gap.column;
  const crossProfile = resolveFlexLinesCrossProfile(
    lines.map(line => ({ minimum: line.minimumCrossSize, natural: line.naturalCrossSize })),
    crossGap,
  );
  const width = options.direction === 'horizontal' ? mainProfile.natural : crossProfile.natural;
  const height = options.direction === 'horizontal' ? crossProfile.natural : mainProfile.natural;

  return {
    bounds: { x: origin.x, y: origin.y, width, height },
    lines,
    slots,
    minimumMainSize: mainProfile.minimum,
    naturalMainSize: mainProfile.natural,
    minimumCrossSize: crossProfile.minimum,
    naturalCrossSize: crossProfile.natural,
  };
};
