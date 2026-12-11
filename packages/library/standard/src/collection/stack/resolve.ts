import type { IRPath } from '@retikz/core';
import { resolveBoxSpacing } from '@retikz/core';
import type { output } from 'zod';

import type { CanonicalCell } from '../_cell/resolve';
import { expandLinearCells, resolveCell } from '../_cell/resolve';
import type { IRStack } from './schema';
import { StackBorderSchema, StackLayoutSchema, StackSchema } from './schema';

/** 解析后的规范化栈模型，已完成数据源展开、单元格样式继承与三边开放边框默认外观补齐，供栈编译管线消费 */
type CanonicalStack = Omit<IRStack, 'items' | 'data' | 'skeleton' | 'dataExpand' | 'layout' | 'padding' | 'border'> & {
  /** 按栈底到栈顶顺序展开并完成 `defaultCell` 样式与布局继承的规范化单元格列表 */
  items: Array<CanonicalCell>;
  /** 补齐默认值后的堆叠方向、操作箭头侧向与单元格间距 */
  layout: output<typeof StackLayoutSchema>;
  /** 解析为四边数值的容器内边距，边框隐藏时依然保留 */
  padding: ReturnType<typeof resolveBoxSpacing>;
  /** 补齐默认描边与填充后的三边开放边框路径属性；为 `undefined` 时隐藏边框 */
  border?: Omit<IRPath, 'type' | 'id' | 'children' | 'kind' | 'kindOptions'>;
};

/**
 * 将栈声明解析为规范化栈模型，展开显式单元格、JSON 数据或骨架输入，合并单元格默认样式并补齐布局、内边距与边框默认值
 *
 * @param source 栈组件的声明对象
 * @returns 规范化后的栈模型，原始输入对象保持不变
 */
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
