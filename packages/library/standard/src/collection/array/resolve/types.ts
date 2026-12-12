import type { CanonicalCell } from '../../_cell/resolve';
import type { CanonicalCollectionIndex } from '../../_index';
import type { IRArray } from '../schema';

/** 已完成输入展开、默认值补齐与单元格样式继承的数组规范化模型，供编译阶段直接测量与排布 */
export type CanonicalArray = Omit<
  IRArray,
  'data' | 'items' | 'layout' | 'index' | 'cellIdMode' | 'dataExpand' | 'skeleton'
> & {
  /** 按声明顺序展开并完成样式与布局继承的单元格列表 */
  items: Array<CanonicalCell>;
  /** 已补齐默认排列方向与间距的数组单轴布局配置 */
  layout: NonNullable<IRArray['layout']> & {
    /** 单元格沿水平行或垂直列排列的最终方向 */
    direction: 'row' | 'column';
    /** 相邻单元格之间以及单元格与索引带之间的净间距 */
    gap: number;
  };
  /** 已解析的索引带配置；为 `false` 时隐藏索引，否则包含最终位置、编号或标签与文本样式 */
  index: CanonicalCollectionIndex;
};
