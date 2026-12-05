import type {
  CompositeOutputChild,
  IRNode,
  CompositeCompileContext,
  CompositeCompileResult,
  CompositeEvaluationResult,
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
  return compileSurfaceContent(sourceSurface, context, (next, proposal) => {
    const result = requiredLayoutProbe(next, next.selectSourceChild(['child']), proposal);
    return { bounds: result.allocationBounds, size: result.slotSize, children: [next.replay(result)] };
  });
};

export function evaluateSurface(source: IRSurface, context: CompositeCompileContext): CompositeEvaluationResult {
  if (context.evaluation.kind === 'layout') return compileSurface(source, context);
  const { axis } = context.evaluation;
  const surface = resolveSurface(source);
  const next = context.withScope(surface);
  const proposal = childProposal(surface, next.proposal);
  const probe = next.measureChild(next.selectSourceChild(['child']), proposal, axis);
  if (probe.kind === 'failed') return next.raise(probe.failure);
  const result = probe.result;
  if (result.axis === 'x')
    return {
      kind: 'contribution',
      contribution: { axis: 'x', width: surfaceAxisSize(next.proposal.x, result.width, axisPadding(surface, 'x')) },
    };
  if (result.axis === 'y')
    return {
      kind: 'contribution',
      contribution: { axis: 'y', height: surfaceAxisSize(next.proposal.y, result.height, axisPadding(surface, 'y')) },
    };
  return {
    kind: 'contribution',
    contribution: {
      axis: 'both',
      width: surfaceAxisSize(next.proposal.x, result.width, axisPadding(surface, 'x')),
      height: surfaceAxisSize(next.proposal.y, result.height, axisPadding(surface, 'y')),
    },
  };
}

type SurfaceContentLayout = {
  bounds: { x: number; y: number };
  size: { width: number; height: number };
  children: ReadonlyArray<CompositeOutputChild>;
  reference?: (id: string, width: number, height: number, top: number) => IRNode;
};

/** 复用 Surface 的内边距、布局提案与绘制；组合可提供自有的引用节点。 */
export function compileSurfaceContent(
  sourceSurface: IRSurface,
  context: CompositeCompileContext,
  layout: (context: CompositeCompileContext, proposal: LayoutProposal) => SurfaceContentLayout,
): CompositeCompileResult {
  const surface = resolveSurface(sourceSurface);
  context = context.withScope(surface);
  const child = layout(context, childProposal(surface, context.proposal));
  const width = surfaceAxisSize(context.proposal.x, child.size.width, axisPadding(surface, 'x'));
  const height = surfaceAxisSize(context.proposal.y, child.size.height, axisPadding(surface, 'y'));
  const allocationBounds = { x: 0, y: 0, width, height };
  const cornerRadius = Math.min(surface.cornerRadius, width / 2, height / 2);
  const top = surface.padding.top - child.bounds.y;
  const reference = surface.id && child.reference ? child.reference(surface.id, width, height, top) : undefined;
  const content = context.createScope(
    {
      zIndex: 0,
      ...(reference && surface.localNamespace ? { localNamespace: true } : {}),
      ...(surface.overflow === LayoutOverflow.Clip ? { clip: surfaceClip(width, height, cornerRadius) } : {}),
    },
    [
      context.createScope(
        { transforms: [{ kind: 'translate', x: surface.padding.left - child.bounds.x, y: top }] },
        child.children,
      ),
    ],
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
    scopeProps.id === undefined || reference
      ? []
      : [
          context.createScope({ localNamespace: true }, [
            { type: 'coordinate', id: 'min', position: [0, 0] },
            { type: 'coordinate', id: 'max', position: [width, height] },
          ]),
        ];

  const { id: _id, localNamespace: _localNamespace, ...placement } = scopeProps;
  return {
    allocationBounds,
    children: [
      context.createScope(reference ? placement : scopeProps, [
        ...background,
        ...envelope,
        content,
        ...border,
        ...(reference ? [context.createScope({ defaults: { reset: true } }, [reference])] : []),
      ]),
    ],
  };
}
