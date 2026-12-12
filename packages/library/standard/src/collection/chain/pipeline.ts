import type { IRPath, IRStep, CompositeCompileContext, CompositeCompileResult } from '@retikz/core';

import { cellReferenceNode, compileCells, measureCell } from '../_cell';
import type { CellPlacement } from '../_cell';
import { layoutChainItems } from './layout';
import { resolveChain } from './resolve';
import type { CanonicalChainItem } from './resolve';
import type { IRChain } from './schema';
import type { MeasuredChainItem } from './types';

/**
 * 将链式复合组件编译为包含单元格、定位引用节点与自动连接路径的核心绘图结果
 * @description 先规范化三类输入并按深度优先顺序一次性测量所有单元格，再在主轴坐标系中完成串并联排布，最后将坐标映射回画布坐标系，在局部命名空间内为相邻单元和并行分支生成核心路径连接
 * @param source 待编译的链式复合组件 IR 节点
 * @param context 核心复合组件编译上下文，用于测量内容、创建局部作用域与构建下沉图元
 * @returns 包含全部单元格、连接路径、外框装饰与整体占用尺寸的编译结果
 */
export const compileChain = (source: IRChain, context: CompositeCompileContext): CompositeCompileResult => {
  const resolved = resolveChain(source);
  const {
    items: _items,
    data: _data,
    skeleton: _skeleton,
    dataExpand: _expand,
    layout: _layout,
    defaultConnection: _connection,
    namespace: _namespace,
    type: _type,
    defaultCell,
    label,
    ...scope
  } = source;
  void _items;
  void _data;
  void _skeleton;
  void _expand;
  void _layout;
  void _connection;
  void _namespace;
  void _type;
  const down = resolved.direction === 'down';

  // 按深度优先出现顺序统一测量所有单元格，排布与连线生成在后续阶段完成
  const measureItems = (items: Array<CanonicalChainItem>): Array<MeasuredChainItem> =>
    items.map(item =>
      item.kind === 'cell'
        ? { kind: 'cell', measured: measureCell(item.cell, context, scope) }
        : { ...item, branches: item.branches.map(measureItems) },
    );
  const measured = measureItems(resolved.items);
  const block = layoutChainItems(measured, resolved.layout, resolved.connection, down);

  // 布局完成后将主轴坐标映射回画布坐标，并为每个单元格生成共享同一分配边界的引用节点供连线寻址
  const targets = new Map(block.cells.map((cell, index) => [cell, { id: `cell-${index}` }]));
  const cells: Array<CellPlacement> = block.cells.map(cell => ({
    measured: cell.measured,
    x: down ? cell.y : cell.x,
    y: down ? cell.x : cell.y,
    width: down ? cell.height : cell.width,
    height: down ? cell.width : cell.height,
    role: 'chain-cell',
  }));
  const referenceNodes = cells.map((cell, index) => cellReferenceNode(`cell-${index}`, cell));
  const paths: Array<IRPath> = block.connections.map(({ from, to, options, autoFraction }) => {
    const route =
      options.route === 'auto' ? (autoFraction === undefined ? 'straight' : down ? '|-|' : '-|-') : options.route;
    const fraction = options.route === 'auto' ? autoFraction : options.fraction;
    const target = targets.get(to)!;
    const step: IRStep =
      route === 'straight'
        ? { type: 'step', kind: 'line', to: target }
        : route === '-|-' || route === '|-|'
          ? { type: 'step', kind: 'fold', via: route, ...(fraction === undefined ? {} : { fraction }), to: target }
          : { type: 'step', kind: 'fold', via: route, to: target };
    return { ...options.path, type: 'path', children: [{ type: 'step', kind: 'move', to: targets.get(from)! }, step] };
  });

  return compileCells(
    cells,
    {
      width: down ? block.height : block.width,
      height: down ? block.width : block.height,
      scope,
      decoration: { style: defaultCell?.style, label },
      extra: [
        context.createScope({ localNamespace: true, defaults: { reset: ['node'] } }, [...referenceNodes, ...paths]),
      ],
    },
    context,
  );
};
