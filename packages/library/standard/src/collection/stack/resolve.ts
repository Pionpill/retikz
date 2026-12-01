import type { IRPath } from '@retikz/core';
import { resolveBoxSpacing } from '@retikz/core';
import type { output } from 'zod';

import type { CanonicalCell } from '../_cell/resolve';
import { expandLinearCells, resolveCell } from '../_cell/resolve';
import type { IRStack } from './schema';
import { StackBorderSchema, StackLayoutSchema, StackSchema } from './schema';

/** 供布局消费的单一栈结构，位置与栈顶不重复存储 */
type CanonicalStack = Omit<IRStack, 'items' | 'data' | 'skeleton' | 'dataExpand' | 'layout' | 'padding' | 'border'> & {
  /** 已展开并完成逐格继承的输入序列 */
  items: Array<CanonicalCell>;
  /** 确定的物理方向与间距 */
  layout: output<typeof StackLayoutSchema>;
  /** 独立于边框可见性的容器留白 */
  padding: ReturnType<typeof resolveBoxSpacing>;
  /** 开放边框的非结构属性；缺失时隐藏 */
  border?: Omit<IRPath, 'type' | 'id' | 'children' | 'kind' | 'kindOptions'>;
};

/** 展开三入口，合并单格继承并物化框的静态默认 */
export const resolveStack = (source: IRStack): CanonicalStack => {
  const { items, data, dataExpand, skeleton, layout, border, padding, ...common } = source;
  const { defaultCell } = common;
  const cells = items ?? expandLinearCells(data !== undefined ? { data, dataExpand } : { skeleton });
  const resolveBorder = (path: NonNullable<CanonicalStack['border']>) => {
    const styleSchema = StackBorderSchema.shape.style.unwrap().shape;
    const style = {
      ...path.style,
      stroke: path.style?.stroke ?? styleSchema.stroke.parse(undefined),
      strokeWidth: path.style?.strokeWidth ?? styleSchema.strokeWidth.parse(undefined),
      fill: path.style?.fill ?? styleSchema.fill.parse(undefined),
    };
    return { ...path, style };
  };
  return {
    ...common,
    items: cells.map((cell, index) =>
      resolveCell(cell, {
        contentPath: items === undefined ? undefined : ['items', index, 'content'],
        overallStyle: defaultCell?.style,
        overallLayout: defaultCell?.layout,
      }),
    ),
    layout: {
      ...layout,
      direction: layout?.direction ?? StackLayoutSchema.shape.direction.parse(undefined),
      reverseArrows: layout?.reverseArrows ?? StackLayoutSchema.shape.reverseArrows.parse(undefined),
      gap: layout?.gap ?? StackLayoutSchema.shape.gap.parse(undefined),
    },
    padding: resolveBoxSpacing(padding ?? StackSchema.options[0].shape.padding.parse(undefined), 0),
    ...(border === false ? {} : { border: resolveBorder(typeof border === 'object' ? border : {}) }),
  };
};
