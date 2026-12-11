import type { IRChild, IRScope, LayoutChildResult, CompositeCompileContext, LayoutProposal } from '@retikz/core';
import { LayoutChildProbeKind } from '@retikz/core';
import type { IRFlexLayout, LayoutArtifactItemBase } from '@retikz/layout';
import { compileFlexLayout, exactLayoutProposal, requiredLayoutProbe } from '@retikz/layout';
import type { BoundsRect, Position } from '@retikz/math';
import type { IRSurface } from '@retikz/standard/presentation';
import { compileSurface, resolveSurface } from '@retikz/standard/presentation';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { DiagramFoundationResolution } from '../../resolve';
import { lowerDiagramFoundation } from './lower';

/** Diagram 外框中单个具名区域的布局与可见几何范围 */
type DiagramFoundationRegionGeometry = Readonly<{
  /** 区域在 Diagram 外框坐标系中的布局分配矩形 */
  allocationBounds: Readonly<BoundsRect>;
  /** 区域在 Diagram 外框坐标系中的可见几何矩形 */
  visualBounds: Readonly<BoundsRect>;
}>;

/** 单次 Diagram 外框装配探测产生的完整外框、各区域几何与绘图区偏移 */
type DiagramFoundationComposition = Readonly<{
  /** 完整外框的布局探测结果，供最终编译结果重放 */
  frame: LayoutChildResult;
  /** 将主绘图区局部坐标转换为外框坐标的平移量 */
  drawingOffset: Readonly<Position>;
  /** 实际参与排版的标题、说明、主绘图区与图例几何 */
  regions: Readonly<{
    /** 存在标题时的标题区域几何 */
    title?: DiagramFoundationRegionGeometry;
    /** 存在说明时的说明区域几何 */
    description?: DiagramFoundationRegionGeometry;
    /** 主绘图区的布局与可见几何 */
    drawing: DiagramFoundationRegionGeometry;
    /** 存在显式图例时的图例区域几何 */
    legend?: DiagramFoundationRegionGeometry;
  }>;
}>;

type FoundationRegionKey = 'title' | 'description' | 'drawing' | 'legend';

type FoundationPlacementState = {
  regions: Partial<Record<FoundationRegionKey, DiagramFoundationRegionGeometry>>;
  drawingOffset?: Readonly<Position>;
};

type SurfaceContentPlacement = Readonly<{
  proposal: LayoutProposal;
  result: LayoutChildResult;
}>;

const isFlexLayout = (child: IRChild): child is IRFlexLayout =>
  'namespace' in child && child.namespace === 'layout' && child.type === 'flexLayout';

/** 将容器局部坐标系下的布局项几何平移至 Diagram 外框坐标系 */
const translateFoundationRegion = (
  item: LayoutArtifactItemBase,
  containerOffset: Readonly<Position>,
): DiagramFoundationRegionGeometry => ({
  allocationBounds: {
    x: item.allocationBounds.x + containerOffset[0],
    y: item.allocationBounds.y + containerOffset[1],
    width: item.allocationBounds.width,
    height: item.allocationBounds.height,
  },
  visualBounds: {
    x: item.visualBounds.x + containerOffset[0],
    y: item.visualBounds.y + containerOffset[1],
    width: item.visualBounds.width,
    height: item.visualBounds.height,
  },
});

const foundationCompositionFailure = (reason: string): never => {
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.FoundationCompositionFailed,
    message: `Diagram Foundation could not expose its canonical Layout placement: ${reason}`,
    details: { stage: 'assemble', path: [], reason },
  });
};

/** 通过 `compileSurface` 捕获实际传递给内容子元素的布局提议与探测结果 */
const captureSurfaceContentPlacement = (
  surface: IRSurface,
  context: CompositeCompileContext,
): SurfaceContentPlacement => {
  let placement: SurfaceContentPlacement | undefined;
  const content = context.bindChild(surface.child, []);
  const observe = (view: CompositeCompileContext): CompositeCompileContext => ({
    ...view,
    withScope: scope => observe(view.withScope(scope)),
    withTheme: theme => observe(view.withTheme(theme)),
    selectSourceChild: () => content,
    layoutChild: (child, proposal) => {
      const probe = view.layoutChild(child, proposal);
      if (child === content && probe.kind === LayoutChildProbeKind.Resolved) {
        placement = { proposal, result: probe.result };
      }

      return probe;
    },
  });
  compileSurface(surface, observe(context));

  return placement ?? foundationCompositionFailure('Surface content placement is missing.');
};

/** 递归解析 Flex 布局产物，收集标题、说明、绘图区与图例在外框坐标系中的几何范围 */
const collectFoundationFlexRegions = (
  flex: IRFlexLayout,
  proposal: LayoutProposal,
  context: CompositeCompileContext,
  containerOffset: Readonly<Position>,
  resolution: DiagramFoundationResolution,
  state: FoundationPlacementState,
): void => {
  const isScope = (child: IRChild): child is IRScope => child.type === 'scope';

  const children = flex.children?.map(item => context.bindChild(item.child, [])) ?? [];
  const artifact = compileFlexLayout(flex, {
    ...context,
    evaluation: { kind: 'layout' },
    proposal,
    selectSourceChild: path => children[path[1] as number],
  }).artifact;
  if (artifact === undefined) return foundationCompositionFailure('FlexLayout returned no placement artifact.');

  artifact.items.forEach(item => {
    const authoredItem = flex.children?.[item.sourceIndex];
    if (authoredItem === undefined) return foundationCompositionFailure('FlexLayout artifact has no authored child.');

    const childOffset: Position = [containerOffset[0] + item.translation.x, containerOffset[1] + item.translation.y];
    if (item.key === 'title' || item.key === 'description' || item.key === 'drawing' || item.key === 'legend') {
      state.regions[item.key] = translateFoundationRegion(item, containerOffset);
      if (item.key === 'drawing') state.drawingOffset = childOffset;
      return;
    }

    if (item.key === 'heading') {
      const title = resolution.presentation?.title;
      const description = resolution.presentation?.description;
      if (title === undefined || description === undefined) {
        const regionKey = title === undefined ? 'description' : 'title';
        state.regions[regionKey] = translateFoundationRegion(item, containerOffset);
        return;
      }

      const headingChild = isScope(authoredItem.child) ? authoredItem.child.children[0] : authoredItem.child;
      if (!isFlexLayout(headingChild)) {
        return foundationCompositionFailure('Heading with title and description did not lower to FlexLayout.');
      }

      collectFoundationFlexRegions(
        headingChild,
        exactLayoutProposal(item.slotBounds),
        context,
        childOffset,
        resolution,
        state,
      );

      return;
    }

    if (item.key === 'main') {
      if (resolution.presentation?.legend === undefined) {
        state.regions.drawing = translateFoundationRegion(item, containerOffset);
        state.drawingOffset = childOffset;
        return;
      }

      if (!isFlexLayout(authoredItem.child)) {
        return foundationCompositionFailure('Drawing and Legend did not lower to FlexLayout.');
      }

      collectFoundationFlexRegions(
        authoredItem.child,
        exactLayoutProposal(item.slotBounds),
        context,
        childOffset,
        resolution,
        state,
      );
    }
  });
};

/**
 * 装配 Diagram 外框与主绘图区，在同一编译探测中返回可重放的外框结果及各具名区域几何
 *
 * @param resolution 已解析的 Diagram 外框与展示区配置
 * @param drawingChild 具体图类型生成的主绘图区子元素
 * @param context 当前复合组件编译上下文
 * @returns 外框探测结果、绘图区平移量及各区域几何
 * @throws {RetikzDiagramError} 外框或 Flex 布局未能返回有效放置产物时抛出 `DIAGRAM_FOUNDATION_COMPOSITION_FAILED`
 */
export const composeDiagramFoundation = (
  resolution: DiagramFoundationResolution,
  drawingChild: IRChild,
  context: CompositeCompileContext,
): DiagramFoundationComposition => {
  const surface = lowerDiagramFoundation(resolution, drawingChild);
  const { padding } = resolveSurface(surface);
  const contentPlacement = captureSurfaceContentPlacement(surface, context);
  const frameProbe = requiredLayoutProbe(context, surface, context.proposal);
  const contentOffset: Position = [
    frameProbe.allocationBounds.x + padding.left - contentPlacement.result.allocationBounds.x,
    frameProbe.allocationBounds.y + padding.top - contentPlacement.result.allocationBounds.y,
  ];
  const state: FoundationPlacementState = { regions: {} };

  if (isFlexLayout(surface.child)) {
    collectFoundationFlexRegions(surface.child, contentPlacement.proposal, context, contentOffset, resolution, state);
  } else {
    state.regions.drawing = {
      allocationBounds: {
        x: contentPlacement.result.allocationBounds.x + contentOffset[0],
        y: contentPlacement.result.allocationBounds.y + contentOffset[1],
        width: contentPlacement.result.allocationBounds.width,
        height: contentPlacement.result.allocationBounds.height,
      },
      visualBounds: {
        x: contentPlacement.result.visualBounds.x + contentOffset[0],
        y: contentPlacement.result.visualBounds.y + contentOffset[1],
        width: contentPlacement.result.visualBounds.width,
        height: contentPlacement.result.visualBounds.height,
      },
    };
    state.drawingOffset = contentOffset;
  }

  if (state.regions.drawing === undefined || state.drawingOffset === undefined) {
    return foundationCompositionFailure('Drawing placement is missing.');
  }

  return {
    frame: frameProbe,
    drawingOffset: state.drawingOffset,
    regions: {
      ...(state.regions.title === undefined ? {} : { title: state.regions.title }),
      ...(state.regions.description === undefined ? {} : { description: state.regions.description }),
      drawing: state.regions.drawing,
      ...(state.regions.legend === undefined ? {} : { legend: state.regions.legend }),
    },
  };
};
