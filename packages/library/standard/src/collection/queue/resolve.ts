import type { IRPath } from '@retikz/core';
import { resolveBoxSpacing } from '@retikz/core';
import type { output } from 'zod';

import type { CanonicalCell } from '../_cell/resolve';
import { expandLinearCells, resolveCell } from '../_cell/resolve';
import type { IRQueue } from './schema';
import { QueueBorderSchema, QueueLayoutSchema, QueueSchema } from './schema';

/** 解析后的规范化队列模型，已完成数据源展开、单元格样式继承与边框默认外观补齐，供队列编译管线消费 */
type CanonicalQueue = Omit<IRQueue, 'items' | 'data' | 'skeleton' | 'dataExpand' | 'layout' | 'padding' | 'border'> & {
  /** 按队首到队尾顺序展开并完成 `defaultCell` 样式与布局继承的规范化单元格列表 */
  items: Array<CanonicalCell>;
  /** 补齐默认值后的队列排列方向与单元格间距 */
  layout: output<typeof QueueLayoutSchema>;
  /** 解析为四边数值的容器内边距，边框隐藏时依然保留 */
  padding: ReturnType<typeof resolveBoxSpacing>;
  /** 补齐默认描边与填充后的两端开放边框路径属性；为 `undefined` 时隐藏边框 */
  border?: Omit<IRPath, 'type' | 'id' | 'children' | 'kind' | 'kindOptions'>;
};

/**
 * 将队列声明解析为规范化队列模型，展开显式单元格、JSON 数据或骨架输入，合并单元格默认样式并补齐布局、内边距与边框默认值
 *
 * @param source 队列组件的声明对象
 * @returns 规范化后的队列模型，原始输入对象保持不变
 */
export const resolveQueue = (source: IRQueue): CanonicalQueue => {
  const { items, data, dataExpand, skeleton, layout, border, padding, ...common } = source;
  const { defaultCell } = common;
  const cells = items ?? expandLinearCells(data !== undefined ? { data, dataExpand } : { skeleton });
  const resolveBorder = (path: NonNullable<CanonicalQueue['border']>) => {
    const styleSchema = QueueBorderSchema.shape.style.unwrap().shape;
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
      direction: layout?.direction ?? QueueLayoutSchema.shape.direction.parse(undefined),
      gap: layout?.gap ?? QueueLayoutSchema.shape.gap.parse(undefined),
    },
    padding: resolveBoxSpacing(padding ?? QueueSchema.options[0].shape.padding.parse(undefined), 0),
    ...(border === false ? {} : { border: resolveBorder(typeof border === 'object' ? border : {}) }),
  };
};
