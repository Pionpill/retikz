import type { CompositeCompileChild, IRPath, CompositeCompileContext, CompositeCompileResult } from '@retikz/core';

import { compileCells, layoutLinearCells, createOperationArrow, linearDirectionVector } from '../_cell';
import { resolveQueue } from './resolve';
import type { IRQueue } from './schema';

/**
 * 将队列声明编译为按队首到队尾排列的线性单元格布局，并生成可选的两端开放平行边框、队尾入队与队首出队箭头及整体标签装饰
 *
 * @param source 队列组件的声明对象
 * @param context 复合组件编译上下文，提供布局测量、结果回放与作用域创建能力
 * @returns 包含队列整体边界尺寸与编译后子图元的复合编译结果
 */
export const compileQueue = (source: IRQueue, context: CompositeCompileContext): CompositeCompileResult => {
  const { namespace, type, items, layout, defaultCell, label, arrow, border, padding, ...scope } = resolveQueue(source);
  const input = typeof arrow === 'object' ? arrow.input : arrow;
  const output = typeof arrow === 'object' ? arrow.output : arrow;
  void namespace;
  void type;
  const { cells, width, height } = layoutLinearCells(items, { ...layout, padding, role: 'queue-cell' }, scope, context);
  const extra: Array<CompositeCompileChild> = [];
  if (border !== undefined) {
    const horizontal = layout.direction === 'left' || layout.direction === 'right';
    const path: IRPath = {
      ...border,
      type: 'path',
      children: horizontal
        ? [
            { type: 'step', kind: 'move', to: [0, 0] },
            { type: 'step', kind: 'line', to: [width, 0] },
            { type: 'step', kind: 'move', to: [0, height] },
            { type: 'step', kind: 'line', to: [width, height] },
          ]
        : [
            { type: 'step', kind: 'move', to: [0, 0] },
            { type: 'step', kind: 'line', to: [0, height] },
            { type: 'step', kind: 'move', to: [width, 0] },
            { type: 'step', kind: 'line', to: [width, height] },
          ],
    };
    extra.push(context.createScope({}, [path]));
  }
  if (cells.length > 0) {
    const [dx, dy] = linearDirectionVector(layout.direction);
    const half = dx === 0 ? height / 2 : width / 2;
    const point = (distance: number): [number, number] => [width / 2 + dx * distance, height / 2 + dy * distance];
    if (input) extra.push(context.createScope({}, [createOperationArrow(input, [point(half + 32), point(half + 8)])]));
    if (output)
      extra.push(context.createScope({}, [createOperationArrow(output, [point(-half - 8), point(-half - 32)])]));
  }
  return compileCells(
    cells,
    { width, height, scope, extra, decoration: { label, style: defaultCell?.style } },
    context,
  );
};
