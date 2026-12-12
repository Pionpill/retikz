import { LayoutAxisProposalKind } from '@retikz/core';
import type {
  CompositeCompileContext,
  CompositeCompileResult,
  CompositeEvaluationResult,
  CompositeOutputChild,
  IRNode,
  LayoutAxisProposal,
  LayoutProposal,
} from '@retikz/core';
import { LayoutOverflow, requiredLayoutProbe } from '@retikz/layout';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../_shared/errors';
import { roundedRectClip, roundedRectPath } from '../../_shared/geometry';
import { resolveSurface } from './resolve';
import type { CanonicalSurface } from './resolve';
import type { IRSurface } from './schema';

/** 承托面板布局计算使用的物理坐标轴 */
type SurfaceAxis = 'x' | 'y';

/** 承托面板内部子内容完成测量与布局后返回的结果描述 */
type SurfaceContentLayout = {
  /** 子内容在自身局部坐标系中的分配边界起点 */
  bounds: { x: number; y: number };
  /** 子内容占用的布局槽位宽高 */
  size: { width: number; height: number };
  /** 放入承托面板内容区域的已编译子节点列表 */
  children: ReadonlyArray<CompositeOutputChild>;
  /** 可选的自定义引用节点构造函数，用于在具名面板中接管外层定位锚点 */
  reference?: (id: string, width: number, height: number, top: number) => IRNode;
};

/** 计算承托面板在指定坐标轴上的两侧内边距之和 */
const axisPadding = (surface: CanonicalSurface, axis: SurfaceAxis): number =>
  axis === 'x' ? surface.padding.left + surface.padding.right : surface.padding.top + surface.padding.bottom;

/**
 * 从父级单轴布局提案中扣除面板内边距，换算为传给子内容的单轴布局提案
 * @param proposal 面板在该轴收到的布局提案
 * @param padding 该轴两侧内边距总和
 * @param axis 当前计算的物理坐标轴
 * @returns 扣除内边距后的子内容单轴布局提案
 * @throws `RetikzStandardError` 当精确提案值或范围提案上限小于面板内边距总和时抛出
 */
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

/** 将面板收到的二维布局提案扣除四边内边距，生成传给唯一子内容的布局提案 */
const childProposal = (surface: CanonicalSurface, proposal: LayoutProposal): LayoutProposal => ({
  x: childAxisProposal(proposal.x, axisPadding(surface, 'x'), 'x'),
  y: childAxisProposal(proposal.y, axisPadding(surface, 'y'), 'y'),
});

/** 根据单轴布局提案与子内容槽位尺寸计算面板最终的外边界尺寸 */
const surfaceAxisSize = (proposal: LayoutAxisProposal, childSlotSize: number, padding: number): number =>
  proposal.kind === LayoutAxisProposalKind.Exact ? proposal.value : childSlotSize + padding;

/**
 * 按承托面板的盒模型与视觉外观编译自定义布局内容
 * @description 负责展开内边距并向子内容回调传递扣除内边距后的布局提案，随后按底层背景（`zIndex: -1`）、偏移定位后的内容层（`zIndex: 0`，开启裁剪时应用圆角路径裁剪）和顶层边框（`zIndex: 1`）的顺序组装渲染子树。当面板声明了 `id` 且 `layout` 未返回自定义引用节点时，会额外插入私有坐标对以保证具名边界覆盖完整分配区域（含内边距与空白区）；若 `layout` 返回了 `reference` 回调，则由该回调生成外层引用节点
 * @param sourceSurface 承托面板 IR 配置
 * @param context 复合节点编译上下文
 * @param layout 子内容布局回调，接收子作用域上下文与扣除内边距后的布局提案，返回子内容原点 `bounds`、槽位尺寸 `size`、子节点列表 `children` 及可选的引用节点构造函数 `reference`
 * @returns 包含整体分配边界与组装后根作用域子节点的编译结果
 * @throws `RetikzStandardError` 当父级精确提案或范围上限小于面板内边距总和时抛出
 */
export const compileSurfaceContent = (
  sourceSurface: IRSurface,
  context: CompositeCompileContext,
  layout: (context: CompositeCompileContext, proposal: LayoutProposal) => SurfaceContentLayout,
): CompositeCompileResult => {
  const surface = resolveSurface(sourceSurface);
  const nextContext = context.withScope(surface);
  const child = layout(nextContext, childProposal(surface, nextContext.proposal));

  const width = surfaceAxisSize(nextContext.proposal.x, child.size.width, axisPadding(surface, 'x'));
  const height = surfaceAxisSize(nextContext.proposal.y, child.size.height, axisPadding(surface, 'y'));
  const allocationBounds = { x: 0, y: 0, width, height };
  const cornerRadius = Math.min(surface.cornerRadius, width / 2, height / 2);
  const top = surface.padding.top - child.bounds.y;
  const reference = surface.id && child.reference ? child.reference(surface.id, width, height, top) : undefined;

  const content = nextContext.createScope(
    {
      zIndex: 0,
      ...(reference && surface.localNamespace ? { localNamespace: true } : {}),
      ...(surface.overflow === LayoutOverflow.Clip ? { clip: roundedRectClip(width, height, cornerRadius) } : {}),
    },
    [
      nextContext.createScope(
        { transforms: [{ kind: 'translate', x: surface.padding.left - child.bounds.x, y: top }] },
        child.children,
      ),
    ],
  );

  const background =
    surface.background === undefined
      ? []
      : [
          roundedRectPath(width, height, cornerRadius, {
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
          roundedRectPath(width, height, cornerRadius, {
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

  // 路径外观不参与作用域的命名锚点包络，这里用私有坐标系将内边距与空白分配区纳入具名面板的几何边界
  const envelope =
    scopeProps.id === undefined || reference
      ? []
      : [
          nextContext.createScope({ localNamespace: true }, [
            { type: 'coordinate', id: 'min', position: [0, 0] },
            { type: 'coordinate', id: 'max', position: [width, height] },
          ]),
        ];

  const { id: _id, localNamespace: _localNamespace, ...placement } = scopeProps;
  void _id;
  void _localNamespace;

  return {
    allocationBounds,
    children: [
      nextContext.createScope(reference ? placement : scopeProps, [
        ...background,
        ...envelope,
        content,
        ...border,
        ...(reference ? [nextContext.createScope({ defaults: { reset: true } }, [reference])] : []),
      ]),
    ],
  };
};

/**
 * 将承托面板复合节点编译为包含背景、裁剪内容层与边框的标准渲染子树
 * @param sourceSurface 承托面板 IR 配置
 * @param context 复合节点编译上下文
 * @returns 包含整体分配边界与渲染子节点的编译结果
 * @throws `RetikzStandardError` 当父级精确提案或范围上限小于面板内边距总和时抛出
 */
export const compileSurface = (sourceSurface: IRSurface, context: CompositeCompileContext): CompositeCompileResult =>
  compileSurfaceContent(sourceSurface, context, (next, proposal) => {
    const result = requiredLayoutProbe(next, next.selectSourceChild(['child']), proposal);
    return { bounds: result.allocationBounds, size: result.slotSize, children: [next.replay(result)] };
  });

/**
 * 按当前编译评估模式执行承托面板的尺寸探测或完整布局编译
 * @description 当评估模式为 `'layout'` 时委托给 `compileSurface` 生成完整子树；其余测量模式仅对唯一子元素执行对应坐标轴的尺寸探测并叠加面板内边距后返回尺寸贡献
 * @param source 承托面板 IR 配置
 * @param context 复合节点编译上下文
 * @returns 布局模式下的完整编译结果，或测量模式下的轴向尺寸贡献
 * @throws `RetikzStandardError` 当父级精确提案或范围上限小于面板内边距总和时抛出
 */
export const evaluateSurface = (source: IRSurface, context: CompositeCompileContext): CompositeEvaluationResult => {
  if (context.evaluation.kind === 'layout') return compileSurface(source, context);

  const { axis } = context.evaluation;
  const surface = resolveSurface(source);
  const next = context.withScope(surface);
  const proposal = childProposal(surface, next.proposal);
  const probe = next.measureChild(next.selectSourceChild(['child']), proposal, axis);
  if (probe.kind === 'failed') return next.raise(probe.failure);

  const { result } = probe;
  switch (result.axis) {
    case 'x':
      return {
        kind: 'contribution',
        contribution: { axis: 'x', width: surfaceAxisSize(next.proposal.x, result.width, axisPadding(surface, 'x')) },
      };
    case 'y':
      return {
        kind: 'contribution',
        contribution: { axis: 'y', height: surfaceAxisSize(next.proposal.y, result.height, axisPadding(surface, 'y')) },
      };
    default:
      return {
        kind: 'contribution',
        contribution: {
          axis: 'both',
          width: surfaceAxisSize(next.proposal.x, result.width, axisPadding(surface, 'x')),
          height: surfaceAxisSize(next.proposal.y, result.height, axisPadding(surface, 'y')),
        },
      };
  }
};
