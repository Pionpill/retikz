import type { CompositeBoundChild, CompositeCompileContext, CompositeCompileResult } from '@retikz/core';
import { requiredLayoutProbe } from '@retikz/layout/compose';

import type { IRBlockHeader, IRBlockRow, IRBlockSection } from '../../schemas';
import { lowerBlockHeaderLayout, lowerBlockRowSurface, lowerBlockSectionSurface } from './structure-lower';

const replayStructureChild = (child: CompositeBoundChild, context: CompositeCompileContext): CompositeCompileResult => {
  const result = requiredLayoutProbe(context, child, context.proposal);
  return { allocationBounds: result.allocationBounds, children: [context.replay(result)] };
};

/** 编译独立 Block Header composite */
export const compileBlockHeader = (source: IRBlockHeader, context: CompositeCompileContext): CompositeCompileResult =>
  replayStructureChild(
    context.transferChild(lowerBlockHeaderLayout(source), [
      ...(source.icon === undefined ? [] : [{ from: ['icon'], to: ['children', 0, 'child'] }]),
      ...(source.trail === undefined
        ? []
        : [{ from: ['trail'], to: ['children', source.icon === undefined ? 1 : 2, 'child'] }]),
    ]),
    context,
  );

/** 编译独立 Block Section composite */
export const compileBlockSection = (source: IRBlockSection, context: CompositeCompileContext): CompositeCompileResult =>
  replayStructureChild(
    context.transferChild(
      lowerBlockSectionSurface(source),
      (source.children ?? []).map((_, index) => ({
        from: ['children', index],
        to: ['child', 'children', index + (source.title === undefined ? 0 : 1), 'child'],
      })),
    ),
    context,
  );

/** 编译独立 Block Row composite */
export const compileBlockRow = (source: IRBlockRow, context: CompositeCompileContext): CompositeCompileResult =>
  replayStructureChild(
    context.transferChild(
      lowerBlockRowSurface(source),
      ('children' in source ? (source.children ?? []) : []).map((_, index) => ({
        from: ['children', index],
        to: ['child', 'children', index, 'child'],
      })),
    ),
    context,
  );
