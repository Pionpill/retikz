import type {
  CompositeCompileContext,
  CompositeCompileResult,
  IRChild,
  IRPath,
  IRStep,
  LayoutChildResult,
} from '@retikz/core';
import { intrinsicLayoutProposal, requiredLayoutProbe, resolveLayoutAxisSize } from '@retikz/layout';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../_shared/errors';
import type { CanonicalTreeItem } from './resolve';
import { resolveTree } from './resolve';
import type { IRTree } from './schema';

/** 单个树节点及其整棵子树的测量与排布度量信息 */
type MeasuredTreeItem = {
  /** 对应的规范化树节点；为 `null` 时表示用于维持兄弟对齐的空占位槽 */
  item: CanonicalTreeItem | null;
  /** 核心布局引擎对该节点的自然尺寸测量结果 */
  result: LayoutChildResult;
  /** 测量后的有序子节点列表 */
  children: Array<MeasuredTreeItem>;
  /** 当前节点所在层级深度，根节点为 `0` */
  depth: number;
  /** 供父子连线引用的节点标识；匿名节点使用内部生成的无冲突临时标识 */
  targetId: string;
  /** 以当前节点为根的子树在交叉轴方向占用的总跨度 */
  span: number;
  /** 当前节点中心在自身子树包络交叉轴上的相对位置 */
  cross: number;
  /** 直属子节点整体在当前子树包络交叉轴上的起始偏移 */
  childStart: number;
};

/**
 * 将树声明编译为按层级与子树包络排布的有序树图元，保留显式节点的外部可引用标识，并在局部命名空间中连接父子节点
 *
 * @param source 树组件的声明对象
 * @param context 复合组件编译上下文，提供布局测量、结果回放与作用域创建能力
 * @returns 包含树整体边界尺寸与编译后子图元的复合编译结果
 * @throws 当外部给定的布局分配空间小于树节点与间距所需的自然尺寸时抛出 `RetikzStandardError`
 */
export const compileTree = (source: IRTree, context: CompositeCompileContext): CompositeCompileResult => {
  const { root, emptyNode, scope, label, layout } = resolveTree(source);
  const horizontal = layout.direction === 'right' || layout.direction === 'left';
  const reverse = layout.direction === 'up' || layout.direction === 'left';
  const levels: Array<number> = [];
  const placed: Array<{ measured: MeasuredTreeItem; x: number; y: number }> = [];
  const explicitIds = new Set<string>();
  const collectIds = (item: CanonicalTreeItem | null) => {
    if (item === null) return;
    if (item.node.id !== undefined) explicitIds.add(item.node.id);
    item.children.forEach(collectIds);
  };
  collectIds(root);
  let nodeOrdinal = 0;
  const measure = (item: CanonicalTreeItem | null, depth: number): MeasuredTreeItem => {
    let targetId = item?.node.id ?? `tree-node-${nodeOrdinal}`;
    while (item?.node.id === undefined && explicitIds.has(targetId)) targetId += '-';
    nodeOrdinal++;
    const result = requiredLayoutProbe(
      context,
      {
        type: 'scope',
        ...(scope.theme === undefined ? {} : { theme: scope.theme }),
        ...(scope.defaults === undefined ? {} : { defaults: scope.defaults }),
        children: [item === null ? emptyNode : { ...item.node, id: targetId }],
      },
      intrinsicLayoutProposal('natural'),
    );
    const main = horizontal ? result.slotSize.width : result.slotSize.height;
    const cross = horizontal ? result.slotSize.height : result.slotSize.width;
    levels[depth] = Math.max(levels[depth] ?? 0, main);
    const measured: MeasuredTreeItem = {
      item,
      result,
      children: [],
      depth,
      targetId,
      span: cross,
      cross: cross / 2,
      childStart: 0,
    };
    measured.children = (item?.children ?? []).map(child => measure(child, depth + 1));
    const childSpan =
      measured.children.reduce((sum, child) => sum + child.span, 0) +
      Math.max(0, measured.children.length - 1) * layout.siblingGap;
    const first = measured.children.at(0);
    const last = measured.children.at(-1);
    if (first !== undefined && last !== undefined) {
      // 只根据直属子槽根中心对齐父节点；子树仍以完整包络隔开
      const center = (first.cross + childSpan - last.span + last.cross) / 2;
      measured.childStart = Math.max(0, cross / 2 - center);
      measured.cross = center + measured.childStart;
      measured.span = Math.max(childSpan, center + cross / 2) + measured.childStart;
    }
    return measured;
  };
  const tree = root === null ? undefined : measure(root, 0);
  const mainSize = levels.reduce((sum, size) => sum + size, 0) + Math.max(0, levels.length - 1) * layout.levelGap;
  const centers: Array<number> = [];
  let cursor = 0;
  for (const size of levels) {
    centers.push(cursor + size / 2);
    cursor += size + layout.levelGap;
  }
  const place = (item: MeasuredTreeItem, start: number) => {
    const cross = start + item.cross;
    const main = reverse ? mainSize - centers[item.depth] : centers[item.depth];
    placed.push({ measured: item, x: horizontal ? main : cross, y: horizontal ? cross : main });
    let offset = start + item.childStart;
    for (const child of item.children) {
      place(child, offset);
      offset += child.span + layout.siblingGap;
    }
  };
  if (tree !== undefined) place(tree, 0);
  const width = horizontal ? mainSize : (tree?.span ?? 0);
  const height = horizontal ? (tree?.span ?? 0) : mainSize;
  const axis = (name: 'x' | 'y', natural: number) =>
    resolveLayoutAxisSize({
      axis: name,
      policy: { kind: 'content' },
      proposal: context.proposal[name],
      minimumContribution: natural,
      naturalContribution: natural,
    }).allocationSize;
  const allocationBounds = { x: 0, y: 0, width: axis('x', width), height: axis('y', height) };
  if (allocationBounds.width + 1e-8 < width || allocationBounds.height + 1e-8 < height)
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.PipelineInvariant,
      message: 'Tree allocation cannot fit its nodes and gaps.',
      details: { allocationBounds, width, height },
    });
  const nodes: Array<IRChild | ReturnType<typeof context.replay>> = [];
  const anonymousNodes: Array<ReturnType<typeof context.replay>> = [];
  const paths: Array<IRPath> = [];
  for (const { measured: item, x, y } of placed) {
    if (item.item === null) continue;
    const { result, item: treeItem } = item;
    const output = treeItem.node.id === undefined ? anonymousNodes : nodes;
    output.push(
      context.replay(result, {
        transforms: [
          {
            kind: 'translate',
            x: x - result.slotSize.width / 2 - result.allocationBounds.x,
            y: y - result.slotSize.height / 2 - result.allocationBounds.y,
          },
        ],
      }),
    );
  }
  for (const { measured: parent } of placed) {
    if (parent.item === null) continue;
    for (const child of parent.children) {
      if (child.item === null || child.item.connection === false) continue;
      const { route, fraction, path } = child.item.connection;
      const from = { id: parent.targetId };
      const to = { id: child.targetId };
      const step: IRStep =
        route === 'straight'
          ? { type: 'step', kind: 'line', to }
          : route === '-|-' || route === '|-|'
            ? { type: 'step', kind: 'fold', via: route, ...(fraction === undefined ? {} : { fraction }), to }
            : { type: 'step', kind: 'fold', via: route, to };
      paths.push({ ...path, type: 'path', children: [{ type: 'step', kind: 'move', to: from }, step] });
    }
  }
  const children: Array<IRChild | ReturnType<typeof context.createScope>> = [
    ...nodes,
    // 匿名节点与内部路径共享局部命名空间，显式节点仍可从外部引用
    context.createScope({ localNamespace: true }, [
      ...anonymousNodes,
      ...(paths.length === 0 ? [] : [context.createScope({ zIndex: -1 }, paths)]),
    ]),
  ];
  if (label !== undefined)
    children.push({
      type: 'node',
      shape: 'rectangle',
      position: [allocationBounds.width / 2, allocationBounds.height / 2],
      style: { fill: 'none', stroke: 'none', strokeWidth: 0 },
      layout: {
        minimumSize: { width: allocationBounds.width, height: allocationBounds.height },
        padding: 0,
        margin: 0,
      },
      label,
    });
  return {
    allocationBounds,
    children: [context.createScope(scope, children)],
  };
};
