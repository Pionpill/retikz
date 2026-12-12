import type { IRGrid, IRGridLine } from '..';
import type { GridNumericBounds } from '../bounds';

/** 补齐默认值与对齐基准后的单方向网格线配置 */
export type CanonicalGridLine = Omit<IRGridLine, 'spacing' | 'origin' | 'includeBoundary' | 'major'> & {
  /** 相邻网格线在当前方向上的正向间距 */
  spacing: number;
  /** 当前方向格点序列的对齐基准坐标 */
  origin: number;
  /** 是否在未命中规则格点的边界处补画网格线 */
  includeBoundary: boolean;
  /** 已补齐索引偏移的主网格线强调配置 */
  major?: NonNullable<IRGridLine['major']> & {
    /** 主网格线相对基准序号的整数偏移量 */
    offset: number;
  };
};

/** 补齐局部边界、双方向线条与外框默认值后的规范化网格配置 */
export type CanonicalGrid = Omit<IRGrid, 'bounds' | 'line' | 'border'> & {
  /** 统一换算到局部坐标系的网格数值边界 */
  bounds: GridNumericBounds;
  /** 网格线配置；为 `false` 时隐藏全部网格线，启用时已展开为独立的竖直与水平配置 */
  line:
    | false
    | {
        /** 竖直方向网格线的规范化配置 */
        vertical: CanonicalGridLine;
        /** 水平方向网格线的规范化配置 */
        horizontal: CanonicalGridLine;
      };
  /** 已补齐外扩间距、同级绘制顺序与线条延伸策略的外框配置 */
  border?: NonNullable<IRGrid['border']> &
    Required<Pick<NonNullable<IRGrid['border']>, 'padding' | 'order' | 'extendLines'>>;
};
