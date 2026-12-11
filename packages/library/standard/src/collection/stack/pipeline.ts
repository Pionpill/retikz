import type { CompositeCompileChild, IRPath, CompositeCompileContext, CompositeCompileResult } from '@retikz/core';

import { compileCells, layoutLinearCells, createOperationArrow, linearDirectionVector } from '../_cell';
import { resolveStack } from './resolve';
import type { IRStack } from './schema';

/**
 * 将栈声明编译为按栈底到栈顶堆叠的线性单元格布局，并生成可选的栈顶开放三边边框、栈顶折线入栈与出栈箭头及整体标签装饰
 *
 * @param source 栈组件的声明对象
 * @param context 复合组件编译上下文，提供布局测量、结果回放与作用域创建能力
 * @returns 包含栈整体边界尺寸与编译后子图元的复合编译结果
 */
export const compileStack = (source: IRStack, context: CompositeCompileContext): CompositeCompileResult => {
  const { namespace, type, items, layout, defaultCell, label, arrow, border, padding, ...scope } = resolveStack(source);
  const input = typeof arrow === 'object' ? arrow.input : arrow;
  const output = typeof arrow === 'object' ? arrow.output : arrow;
  void namespace;
  void type;
  const { direction, reverseArrows } = layout;
  const { cells, width, height } = layoutLinearCells(items, { ...layout, padding, role: 'stack-cell' }, scope, context);
  const extra: Array<CompositeCompileChild> = [];
  if (border !== undefined) {
    // 从开放端一侧开始，连续经过封闭端两角，再到另一侧
    const corners: Record<typeof direction, Array<[number, number]>> = {
      up: [
        [0, 0],
        [0, height],
        [width, height],
        [width, 0],
      ],
      down: [
        [width, height],
        [width, 0],
        [0, 0],
        [0, height],
      ],
      left: [
        [0, height],
        [width, height],
        [width, 0],
        [0, 0],
      ],
      right: [
        [width, 0],
        [0, 0],
        [0, height],
        [width, height],
      ],
    };
    const points = corners[direction];
    const path: IRPath = {
      ...border,
      type: 'path',
      children: points.map((point, index) =>
        index === 0 ? { type: 'step', kind: 'move', to: point } : { type: 'step', kind: 'line', to: point },
      ),
    };
    extra.push(context.createScope({}, [path]));
  }
  if (cells.length > 0) {
    const [dx, dy] = linearDirectionVector(direction);
    const half = dx === 0 ? height / 2 : width / 2;
    const separation = (dx === 0 ? width : height) / 4;
    const sideSign = reverseArrows ? -1 : 1;
    const point = (side: number, outward: number): [number, number] => [
      width / 2 + dx * (half + outward) - dy * side * sideSign,
      height / 2 + dy * (half + outward) + dx * side * sideSign,
    ];
    if (input)
      extra.push(
        context.createScope({}, [
          createOperationArrow(input, [point(-separation - 24, 32), point(-separation, 32), point(-separation, 8)]),
        ]),
      );
    if (output)
      extra.push(
        context.createScope({}, [
          createOperationArrow(output, [point(separation, 8), point(separation, 32), point(separation + 24, 32)]),
        ]),
      );
  }
  return compileCells(
    cells,
    { width, height, scope, extra, decoration: { label, style: defaultCell?.style } },
    context,
  );
};
