import type { CanonicalCell } from '../../_cell/resolve';
import type { CanonicalCollectionIndex } from '../../_index';
import type { IRMatrix } from '../schema';

/** 解析后的规范化矩阵模型，已完成数据源展开、单元格样式继承与默认布局间距补齐，供矩阵编译管线消费 */
export type CanonicalMatrix = Omit<
  IRMatrix,
  'items' | 'data' | 'skeleton' | 'dataExpand' | 'cellIdMode' | 'layout' | 'index'
> & {
  /** 按原始行列顺序排列的规范化二维单元格数组，已合并 `defaultCell` 的样式与布局继承 */
  items: Array<Array<CanonicalCell>>;
  /** 已展开为明确行间距与列间距的矩阵布局配置 */
  layout: NonNullable<IRMatrix['layout']> & {
    /** 行间距与列间距的数值配置 */
    gap: {
      /** 相邻两行单元格之间的间距 */
      row: number;
      /** 相邻两列单元格之间的间距 */
      column: number;
    };
  };
  /** 规范化后的行索引与列索引配置，任一轴为 `false` 表示不显示该轴索引 */
  index: {
    /** 行索引配置，`false` 表示隐藏行索引 */
    row: CanonicalCollectionIndex;
    /** 列索引配置，`false` 表示隐藏列索引 */
    column: CanonicalCollectionIndex;
  };
};
