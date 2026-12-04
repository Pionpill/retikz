import type {
  CompositeBoundChild,
  CompositeCompileScopeProps,
  LayoutChildResult,
  CompositeCompileContext,
  CompositeCompileResult,
  LayoutAxisProposal,
  LayoutProposal,
} from '@retikz/core';
import { LayoutAxisProposalKind } from '@retikz/core';
import { LayoutOverflow, requiredLayoutProbe } from '@retikz/layout/compose';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../shared/errors';
import { surfaceBoundaryPath, surfaceClip } from '../../shared/surface-geometry';
import type { CanonicalSurface } from './resolve';
import { resolveSurface } from './resolve';
import type { IRSurface } from './types';

type SurfaceAxis = 'x' | 'y';

/** 取得一个物理轴两侧的 Surface padding 总量 */
const axisPadding = (surface: CanonicalSurface, axis: SurfaceAxis): number =>
  axis === 'x' ? surface.padding.left + surface.padding.right : surface.padding.top + surface.padding.bottom;

/** 把 Surface 收到的单轴 proposal 转成 content child proposal */
const childAxisProposal = (proposal: LayoutAxisProposal, padding: number, axis: SurfaceAxis): LayoutAxisProposal => {
  if (proposal.kind === LayoutAxisProposalKind.Intrinsic) return proposal;
  if (proposal.kind === LayoutAxisProposalKind.Exact) {
    if (proposal.value < padding) {
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.PipelineInvariant,
        message: `standard.surface ${axis} exact proposal cannot fit Surface padding`,
        details: { axis, padding, proposal: proposal.value },
      });
    }

    return { kind: LayoutAxisProposalKind.Exact, value: proposal.value - padding };
  }

  if (proposal.max !== undefined && proposal.max < padding) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.PipelineInvariant,
      message: `standard.surface ${axis} range proposal cannot fit Surface padding`,
      details: { axis, padding, proposalMax: proposal.max },
    });
  }

  return {
    kind: LayoutAxisProposalKind.Range,
    min: Math.max(0, proposal.min - padding),
    ...(proposal.max === undefined ? {} : { max: proposal.max - padding }),
  };
};

/** 把 Surface parent proposal 转成唯一 child 的 content proposal */
const childProposal = (surface: CanonicalSurface, proposal: LayoutProposal): LayoutProposal => ({
  x: childAxisProposal(proposal.x, axisPadding(surface, 'x'), 'x'),
  y: childAxisProposal(proposal.y, axisPadding(surface, 'y'), 'y'),
});

/** 解析 Surface 在当前轴的最终 border-box 尺寸 */
const surfaceAxisSize = (proposal: LayoutAxisProposal, childSlotSize: number, padding: number): number =>
  proposal.kind === LayoutAxisProposalKind.Exact ? proposal.value : childSlotSize + padding;

/** 将一个 canonical Surface 编译为普通 Core Scope/Path/replay 输出 */
export const compileSurface = (sourceSurface: IRSurface, context: CompositeCompileContext): CompositeCompileResult => {
  return compileSurfaceContent(sourceSurface, context, context.selectSourceChild(['child']));
};

/** 复用 Surface 盒模型，用最终子项布局为具名 Scope 提供附加锚点。 */
export function compileSurfaceContent(
  sourceSurface: IRSurface,
  context: CompositeCompileContext,
  contentChild: IRSurface['child'] | CompositeBoundChild,
  anchors?: (child: LayoutChildResult, width: number, top: number) => CompositeCompileScopeProps['namedAnchors'],
): CompositeCompileResult {
  const surface = resolveSurface(sourceSurface);
  context = context.withScope(surface);
  const child = requiredLayoutProbe(context, contentChild, childProposal(surface, context.proposal));

  const width = surfaceAxisSize(context.proposal.x, child.slotSize.width, axisPadding(surface, 'x'));
  const height = surfaceAxisSize(context.proposal.y, child.slotSize.height, axisPadding(surface, 'y'));
  const allocationBounds = { x: 0, y: 0, width, height };
  const cornerRadius = Math.min(surface.cornerRadius, width / 2, height / 2);

  const replay = context.replay(child, {
    transforms: [
      {
        kind: 'translate',
        x: surface.padding.left - child.allocationBounds.x,
        y: surface.padding.top - child.allocationBounds.y,
      },
    ],
  });
  const content = context.createScope(
    {
      zIndex: 0,
      ...(surface.overflow === LayoutOverflow.Clip ? { clip: surfaceClip(width, height, cornerRadius) } : {}),
    },
    [replay],
  );

  const background =
    surface.background === undefined
      ? []
      : [
          surfaceBoundaryPath(width, height, cornerRadius, {
            zIndex: -1,
            style: {
              fill: surface.background.fill,
              ...(surface.background.opacity === undefined ? {} : { opacity: surface.background.opacity }),
              stroke: 'none',
            },
          }),
        ];
  const border =
    surface.border === undefined
      ? []
      : [
          surfaceBoundaryPath(width, height, cornerRadius, {
            zIndex: 1,
            style: { ...surface.border, fill: 'none' },
          }),
        ];

  const {
    namespace: _namespace,
    type: _type,
    child: _child,
    padding: _padding,
    overflow: _overflow,
    background: _background,
    border: _border,
    cornerRadius: _cornerRadius,
    ...scopeProps
  } = surface;
  void _namespace;
  void _type;
  void _child;
  void _padding;
  void _overflow;
  void _background;
  void _border;
  void _cornerRadius;

  // Path 外观不参与 Core Scope 的锚点包络。用私有坐标把 padding 和空白分配区也纳入具名 Surface 的几何。
  const envelope =
    scopeProps.id === undefined
      ? []
      : [
          context.createScope({ localNamespace: true }, [
            { type: 'coordinate', id: 'min', position: [0, 0] },
            { type: 'coordinate', id: 'max', position: [width, height] },
          ]),
        ];

  const namedAnchors =
    scopeProps.id && anchors ? anchors(child, width, surface.padding.top - child.allocationBounds.y) : undefined;
  return {
    allocationBounds,
    children: [
      context.createScope(namedAnchors ? { ...scopeProps, namedAnchors } : scopeProps, [
        ...background,
        ...envelope,
        content,
        ...border,
      ]),
    ],
  };
}
