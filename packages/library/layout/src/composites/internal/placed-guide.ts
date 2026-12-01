import type { LayoutChildResult } from '@retikz/core';
import { LayoutAlignmentGuideDimension, BuiltinLayoutAlignmentGuideName } from '@retikz/core';

/** 读取 placement translation 后的真实 guide 或 allocation edge 坐标 */
export const placedGuideCoordinate = (
  placed: { result: LayoutChildResult; translation: { y: number } },
  name: 'first-baseline' | 'last-baseline',
): Readonly<{ coordinate: number; real: boolean }> => {
  const guide = placed.result.alignmentGuides?.find(
    value => value.dimension === LayoutAlignmentGuideDimension.Y && value.name === name,
  );
  if (guide !== undefined) return { coordinate: guide.position + placed.translation.y, real: true };

  const edge =
    name === BuiltinLayoutAlignmentGuideName.FirstBaseline
      ? placed.result.allocationBounds.y
      : placed.result.allocationBounds.y + placed.result.allocationBounds.height;

  return { coordinate: edge + placed.translation.y, real: false };
};
