import type { BoundsInsets, BoundsRect } from '@retikz/math';
import { boundsToRect, mergeBounds, rectToBounds } from '@retikz/math';

import type {
  CanonicalFlowLayoutOptions,
  FlowLayoutElementOutput,
  FlowLayoutExecutionContext,
  FlowLayoutOutput,
  InputFlowLayoutComputation,
  InputFlowLayoutElement,
  InputFlowLayoutRelation,
} from '../../../contract';
import type { FlowDirection } from '../../../shared';
import { routeFlowRelations } from '../routing';
import type { LayeredRankEdge } from './topology';
import { resolveLayeredRanks } from './topology';

type LayeredInputIndex = Readonly<{
  scopes: ReadonlyMap<string, ReadonlyArray<string>>;
  kinds: ReadonlyMap<string, InputFlowLayoutElement['kind']>;
}>;

type PlacedElement = Readonly<{
  input: InputFlowLayoutElement;
  bounds: Readonly<BoundsRect>;
  children?: ScopeLayoutResult;
}>;

type ScopeLayoutResult = Readonly<{
  width: number;
  height: number;
  elements: ReadonlyArray<PlacedElement>;
}>;

type SizedElement = Readonly<{
  input: InputFlowLayoutElement;
  width: number;
  height: number;
  margin: Readonly<BoundsInsets>;
  children?: ScopeLayoutResult;
}>;

const ZERO_INSETS: Readonly<BoundsInsets> = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

/** 将分组内固定容器溢出后代的完整占位并入分组内容边界，并将子树平移至原点对齐 */
const encloseGroupContent = (content: ScopeLayoutResult): ScopeLayoutResult => {
  let bounds = rectToBounds({ x: 0, y: 0, width: content.width, height: content.height });

  const visit = (elements: ReadonlyArray<PlacedElement>, offsetX: number, offsetY: number): void => {
    for (const element of elements) {
      const x = element.bounds.x + offsetX;
      const y = element.bounds.y + offsetY;
      const margin = element.input.kind === 'leaf' ? element.input.margin : ZERO_INSETS;
      bounds = mergeBounds(
        bounds,
        rectToBounds({
          x: x - margin.left,
          y: y - margin.top,
          width: element.bounds.width + margin.left + margin.right,
          height: element.bounds.height + margin.top + margin.bottom,
        }),
      )!;
      if (element.input.kind === 'layout' && element.children !== undefined) visit(element.children.elements, x, y);
    }
  };

  visit(content.elements, 0, 0);
  const complete = boundsToRect(bounds);

  return {
    width: complete.width,
    height: complete.height,
    elements: content.elements.map(element => ({
      ...element,
      bounds: { ...element.bounds, x: element.bounds.x - complete.x, y: element.bounds.y - complete.y },
    })),
  };
};

const buildInputIndex = (elements: ReadonlyArray<InputFlowLayoutElement>): LayeredInputIndex => {
  const scopes = new Map<string, ReadonlyArray<string>>();
  const kinds = new Map<string, InputFlowLayoutElement['kind']>();

  const visit = (items: ReadonlyArray<InputFlowLayoutElement>, ancestors: ReadonlyArray<string>): void => {
    for (const item of items) {
      scopes.set(item.id, ancestors);
      kinds.set(item.id, item.kind);
      if (item.kind !== 'leaf') visit(item.elements, [...ancestors, item.id]);
    }
  };

  visit(elements, []);

  return { scopes, kinds };
};

const commonScope = (source: ReadonlyArray<string>, target: ReadonlyArray<string>): string | undefined => {
  let result: string | undefined;
  const length = Math.min(source.length, target.length);

  for (let index = 0; index < length; index += 1) {
    if (source[index] !== target[index]) break;
    result = source[index];
  }

  return result;
};

const directChildId = (endpoint: string, scopes: ReadonlyArray<string>, scopeId: string | undefined): string => {
  if (scopeId === undefined) return scopes[0] ?? endpoint;
  const index = scopes.indexOf(scopeId);
  return index < 0 ? endpoint : (scopes[index + 1] ?? endpoint);
};

const rankEdgesForScope = (
  relations: ReadonlyArray<InputFlowLayoutRelation>,
  index: LayeredInputIndex,
  scopeId: string | undefined,
): ReadonlyArray<LayeredRankEdge> =>
  index.kinds.get(scopeId ?? '') === 'layout'
    ? []
    : relations.flatMap(relation => {
        if (relation.direction === 'none' || relation.direction === 'both') return [];

        const sourceScopes = index.scopes.get(relation.source.id) ?? [];
        const targetScopes = index.scopes.get(relation.target.id) ?? [];
        if (commonScope(sourceScopes, targetScopes) !== scopeId) return [];

        const authoredSource = directChildId(relation.source.id, sourceScopes, scopeId);
        const authoredTarget = directChildId(relation.target.id, targetScopes, scopeId);
        const source = relation.direction === 'reverse' ? authoredTarget : authoredSource;
        const target = relation.direction === 'reverse' ? authoredSource : authoredTarget;

        return source === target ? [] : [{ source, target }];
      });

/** 将线性排列容器内关系标签的主轴尺寸均分累加到两端直接子项的外边距中，保留显式 `gap` 作为净空 */
const withLayoutLabelMargins = (
  children: ReadonlyArray<SizedElement>,
  layout: CanonicalFlowLayoutOptions,
  relations: ReadonlyArray<InputFlowLayoutRelation>,
  index: LayeredInputIndex,
  layoutId: string,
): ReadonlyArray<SizedElement> => {
  const childIndices = new Map(children.map((child, childIndex) => [child.input.id, childIndex]));
  const additions = new Map(children.map(child => [child.input.id, { ...ZERO_INSETS }]));

  const reserveMargin = (id: string, side: keyof BoundsInsets, value: number): void => {
    const margin = additions.get(id);
    if (margin !== undefined) margin[side] = Math.max(margin[side], value);
  };

  for (const relation of relations) {
    if (relation.labelSize === undefined) continue;

    const sourceScopes = index.scopes.get(relation.source.id) ?? [];
    const targetScopes = index.scopes.get(relation.target.id) ?? [];
    if (commonScope(sourceScopes, targetScopes) !== layoutId) continue;

    const source = directChildId(relation.source.id, sourceScopes, layoutId);
    const target = directChildId(relation.target.id, targetScopes, layoutId);
    const sourceIndex = childIndices.get(source);
    const targetIndex = childIndices.get(target);
    if (sourceIndex === undefined || targetIndex === undefined || sourceIndex === targetIndex) continue;

    const first = sourceIndex < targetIndex ? source : target;
    const second = sourceIndex < targetIndex ? target : source;
    const halfExtent =
      (layout.direction === 'right' || layout.direction === 'left'
        ? relation.labelSize.width
        : relation.labelSize.height) / 2;
    if (layout.direction === 'right') {
      reserveMargin(first, 'right', halfExtent);
      reserveMargin(second, 'left', halfExtent);
    } else if (layout.direction === 'left') {
      reserveMargin(first, 'left', halfExtent);
      reserveMargin(second, 'right', halfExtent);
    } else if (layout.direction === 'down') {
      reserveMargin(first, 'bottom', halfExtent);
      reserveMargin(second, 'top', halfExtent);
    } else {
      reserveMargin(first, 'top', halfExtent);
      reserveMargin(second, 'bottom', halfExtent);
    }
  }

  return children.map(child => {
    const addition = additions.get(child.input.id) ?? ZERO_INSETS;
    return {
      ...child,
      margin: {
        top: child.margin.top + addition.top,
        right: child.margin.right + addition.right,
        bottom: child.margin.bottom + addition.bottom,
        left: child.margin.left + addition.left,
      },
    };
  });
};

const sizeElement = (
  input: InputFlowLayoutElement,
  relations: ReadonlyArray<InputFlowLayoutRelation>,
  index: LayeredInputIndex,
  placeLayout: FlowLayoutExecutionContext['placeLayout'],
): SizedElement => {
  if (input.kind === 'leaf') {
    return { input, width: input.size.width, height: input.size.height, margin: input.margin };
  }

  if (input.kind === 'layout') {
    const sizedChildren = input.elements.map(element => sizeElement(element, relations, index, placeLayout));
    const childrenWithLabelMargins =
      input.placement.kind === 'linear'
        ? withLayoutLabelMargins(sizedChildren, input.layout, relations, index, input.id)
        : sizedChildren;
    const placement = placeLayout({
      layout: {
        ...input.placement,
        id: input.id,
      },
      elements: childrenWithLabelMargins.map(element => ({
        id: element.input.id,
        size: { width: element.width, height: element.height },
        margin: element.margin,
      })),
    });
    const placementById = new Map(placement.elements.map(element => [element.id, element.bounds]));
    const children: ScopeLayoutResult = {
      width: input.allocatedWidth ?? placement.bounds.width,
      height: placement.bounds.height,
      elements: childrenWithLabelMargins.map(element => ({
        input: element.input,
        bounds: placementById.get(element.input.id)!,
        ...(element.children === undefined ? {} : { children: element.children }),
      })),
    };

    return {
      input,
      width: input.allocatedWidth ?? placement.bounds.width,
      height: placement.bounds.height,
      margin: ZERO_INSETS,
      children,
    };
  }

  const children = encloseGroupContent(
    layoutScope(input.elements, input.layout, relations, index, input.id, placeLayout),
  );

  return {
    input,
    width:
      input.allocatedWidth ??
      Math.max(input.minimumSize.width, input.contentInsets.left + children.width + input.contentInsets.right),
    height:
      input.allocatedHeight ??
      Math.max(input.minimumSize.height, input.contentInsets.top + children.height + input.contentInsets.bottom),
    margin: ZERO_INSETS,
    children,
  };
};

/** 将任意主方向下的元素物理尺寸与外边距统一旋转投影到向右的规范主轴坐标系 */
const projectSizedElementToCanonicalAxes = (element: SizedElement, direction: FlowDirection): SizedElement => {
  if (direction === 'right') return element;
  if (direction === 'left') {
    return {
      ...element,
      margin: { ...element.margin, right: element.margin.left, left: element.margin.right },
    };
  }

  return {
    ...element,
    width: element.height,
    height: element.width,
    margin:
      direction === 'down'
        ? {
            top: element.margin.left,
            right: element.margin.bottom,
            bottom: element.margin.right,
            left: element.margin.top,
          }
        : {
            top: element.margin.left,
            right: element.margin.top,
            bottom: element.margin.right,
            left: element.margin.bottom,
          },
  };
};

const transformBounds = (
  bounds: Readonly<BoundsRect>,
  direction: FlowDirection,
  width: number,
): Readonly<BoundsRect> => {
  if (direction === 'right') return bounds;
  if (direction === 'left') return { ...bounds, x: width - bounds.x - bounds.width };
  if (direction === 'down') {
    return { x: bounds.y, y: bounds.x, width: bounds.height, height: bounds.width };
  }

  return {
    x: bounds.y,
    y: width - bounds.x - bounds.width,
    width: bounds.height,
    height: bounds.width,
  };
};

/** 计算作用域内各相邻层级间距，为跨层关系标签预留完整主轴尺寸 */
const rankGapsForScope = (
  relations: ReadonlyArray<InputFlowLayoutRelation>,
  index: LayeredInputIndex,
  scopeId: string | undefined,
  ranks: ReadonlyMap<string, number>,
  rankValues: ReadonlyArray<number>,
  direction: FlowDirection,
  defaultGap: number,
): ReadonlyArray<number> => {
  const gaps = rankValues.slice(1).map(() => defaultGap);

  for (const relation of relations) {
    if (relation.labelSize === undefined) continue;

    const sourceScopes = index.scopes.get(relation.source.id) ?? [];
    const targetScopes = index.scopes.get(relation.target.id) ?? [];
    if (commonScope(sourceScopes, targetScopes) !== scopeId) continue;

    const source = directChildId(relation.source.id, sourceScopes, scopeId);
    const target = directChildId(relation.target.id, targetScopes, scopeId);
    const sourceRank = ranks.get(source);
    const targetRank = ranks.get(target);
    if (sourceRank === undefined || targetRank === undefined || sourceRank === targetRank) continue;

    const labelExtent =
      direction === 'right' || direction === 'left' ? relation.labelSize.width : relation.labelSize.height;
    const requiredGap = labelExtent + defaultGap;
    const start = Math.min(sourceRank, targetRank);
    const end = Math.max(sourceRank, targetRank);
    rankValues.slice(1).forEach((rank, gapIndex) => {
      if (rank > start && rank <= end) gaps[gapIndex] = Math.max(gaps[gapIndex] ?? defaultGap, requiredGap);
    });
  }

  return gaps;
};

const layoutScope = (
  inputs: ReadonlyArray<InputFlowLayoutElement>,
  layout: CanonicalFlowLayoutOptions,
  relations: ReadonlyArray<InputFlowLayoutRelation>,
  index: LayeredInputIndex,
  scopeId: string | undefined,
  placeLayout: FlowLayoutExecutionContext['placeLayout'],
): ScopeLayoutResult => {
  const sized = inputs.map(input =>
    projectSizedElementToCanonicalAxes(sizeElement(input, relations, index, placeLayout), layout.direction),
  );
  const ranks = resolveLayeredRanks(
    sized.map(element => ({
      id: element.input.id,
      ...(element.input.rank === undefined ? {} : { rank: element.input.rank }),
    })),
    rankEdgesForScope(relations, index, scopeId),
  );

  const rankValues = [...new Set(sized.map(element => ranks.get(element.input.id) ?? 0))].sort((a, b) => a - b);
  const rankGaps = rankGapsForScope(relations, index, scopeId, ranks, rankValues, layout.direction, layout.rankGap);
  const rankLayouts = rankValues.map(rank => {
    const members = sized.filter(element => (ranks.get(element.input.id) ?? 0) === rank);
    const width = Math.max(0, ...members.map(element => element.margin.left + element.width + element.margin.right));
    const height = members.reduce(
      (total, element, memberIndex) =>
        total +
        element.margin.top +
        element.height +
        element.margin.bottom +
        (memberIndex < members.length - 1 ? layout.nodeGap : 0),
      0,
    );

    return { members, width, height };
  });

  const canonical: Array<PlacedElement> = [];
  let rankX = 0;
  let canonicalWidth = 0;
  const canonicalHeight = Math.max(0, ...rankLayouts.map(rank => rank.height));

  for (const [rankIndex, rank] of rankLayouts.entries()) {
    let rankY = (canonicalHeight - rank.height) / 2;
    rank.members.forEach((element, memberIndex) => {
      const bounds = {
        x: rankX + element.margin.left,
        y: rankY + element.margin.top,
        width: element.width,
        height: element.height,
      };
      canonical.push({
        input: element.input,
        bounds,
        ...(element.children === undefined ? {} : { children: element.children }),
      });
      rankY += element.margin.top + element.height + element.margin.bottom;
      if (memberIndex < rank.members.length - 1) rankY += layout.nodeGap;
    });
    canonicalWidth = Math.max(canonicalWidth, rankX + rank.width);
    rankX += rank.width + (rankGaps[rankIndex] ?? 0);
  }

  const width = layout.direction === 'up' || layout.direction === 'down' ? canonicalHeight : canonicalWidth;
  const height = layout.direction === 'up' || layout.direction === 'down' ? canonicalWidth : canonicalHeight;

  return {
    width,
    height,
    elements: canonical.map(element => ({
      ...element,
      bounds: transformBounds(element.bounds, layout.direction, canonicalWidth),
    })),
  };
};

const flattenElements = (
  elements: ReadonlyArray<PlacedElement>,
  offsetX: number,
  offsetY: number,
  output: Array<FlowLayoutElementOutput>,
): void => {
  for (const element of elements) {
    const bounds = { ...element.bounds, x: element.bounds.x + offsetX, y: element.bounds.y + offsetY };
    output.push({ id: element.input.id, bounds });
    if (element.input.kind !== 'leaf' && element.children !== undefined) {
      if (element.input.kind === 'layout') {
        flattenElements(element.children.elements, bounds.x, bounds.y, output);
        continue;
      }

      const contentWidth = bounds.width - element.input.contentInsets.left - element.input.contentInsets.right;
      const naturalHeight = Math.max(
        element.input.minimumSize.height,
        element.input.contentInsets.top + element.children.height + element.input.contentInsets.bottom,
      );
      const contentHeight =
        (element.input.allocatedHeight === undefined ? bounds.height : naturalHeight) -
        element.input.contentInsets.top -
        element.input.contentInsets.bottom;
      const horizontalOffset =
        element.input.layout.direction === 'down' || element.input.layout.direction === 'up'
          ? (contentWidth - element.children.width) / 2
          : 0;
      const verticalOffset =
        element.input.layout.direction === 'right' || element.input.layout.direction === 'left'
          ? (contentHeight - element.children.height) / 2
          : 0;
      flattenElements(
        element.children.elements,
        bounds.x + element.input.contentInsets.left + horizontalOffset,
        bounds.y + element.input.contentInsets.top + verticalOffset,
        output,
      );
    }
  }
};

/**
 * 执行内置 `layered` 分层布局算法，计算全部元素的根坐标系边界与关系参考路线
 *
 * @param input 已测量的元素树、关系列表与根作用域配置
 * @param context 提供固定容器排列与端点查询的同步执行上下文
 * @returns 完整的元素与关系布局结果
 */
export const layoutLayeredFlow = (
  input: InputFlowLayoutComputation,
  context: FlowLayoutExecutionContext,
): FlowLayoutOutput => {
  const index = buildInputIndex(input.elements);
  const root = layoutScope(input.elements, input.layout, input.relations, index, undefined, context.placeLayout);
  const elements: Array<FlowLayoutElementOutput> = [];
  flattenElements(root.elements, 0, 0, elements);
  const byId = new Map(elements.map(element => [element.id, element]));

  return {
    elements: [...index.kinds.keys()].map(id => byId.get(id)!),
    relations: routeFlowRelations(input, elements, context),
  };
};

/**
 * 复用分层布局的容器排版与标签预留规则，测量单个 Flow 元素子树的自然宽高
 *
 * @param element 待测量的元素节点（实体、分组或固定排列容器）
 * @param input 所属的完整布局计算输入
 * @param placeLayout 固定排列容器的执行回调
 * @returns 测量得到的自然宽度与高度
 */
export const measureFlowLayoutElement = (
  element: InputFlowLayoutElement,
  input: InputFlowLayoutComputation,
  placeLayout: FlowLayoutExecutionContext['placeLayout'],
): Readonly<{ width: number; height: number }> => {
  const measured = sizeElement(element, input.relations, buildInputIndex(input.elements), placeLayout);
  return { width: measured.width, height: measured.height };
};
