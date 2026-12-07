import { LayoutAxisProposalKind, LayoutIntrinsicMode } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import {
  compileFlexLayout,
  contentRectOf,
  createLayoutArtifactContainer,
  placeLayoutChild,
  replayLayoutChildren,
  resolveLayoutAxisSize,
  unionLayoutArtifactRects,
} from '../../src';

describe('Layout 公共布局组合契约', () => {
  it('公开规范编译器和原子布局助手', () => {
    expect(compileFlexLayout).toBeTypeOf('function');
    expect(contentRectOf).toBeTypeOf('function');
    expect(resolveLayoutAxisSize).toBeTypeOf('function');
    expect(placeLayoutChild).toBeTypeOf('function');
    expect(replayLayoutChildren).toBeTypeOf('function');
    expect(createLayoutArtifactContainer).toBeTypeOf('function');
    expect(unionLayoutArtifactRects).toBeTypeOf('function');
  });

  it('保留规范几何和故障语义', () => {
    expect(contentRectOf({ x: 0, y: 0, width: 10, height: 6 }, { top: 4, right: 8, bottom: 4, left: 7 })).toEqual({
      x: 7,
      y: 4,
      width: 0,
      height: 0,
    });
    expect(unionLayoutArtifactRects([])).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    expect(() =>
      resolveLayoutAxisSize({
        axis: 'x',
        policy: { kind: 'fill' },
        proposal: { kind: LayoutAxisProposalKind.Intrinsic, mode: LayoutIntrinsicMode.Natural },
        minimumContribution: 0,
        naturalContribution: 0,
      }),
    ).toThrow('Layout fill requires a finite parent allocation on x');
  });
});
