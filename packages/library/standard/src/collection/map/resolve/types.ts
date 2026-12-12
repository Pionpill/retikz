import type { CanonicalCell } from '../../_cell/resolve';
import type { IRMap } from '../schema';

/** 已完成输入展开、行列间距归一化与单元格样式继承的键值映射规范化模型，供编译阶段直接测量与排布 */
export type CanonicalMap = Omit<IRMap, 'data' | 'entries' | 'layout' | 'dataExpand' | 'skeleton'> & {
  /** 按声明顺序展开并完成键、值各自角色样式继承的条目列表 */
  entries: Array<{
    /** 已完成整体、键角色与单格样式继承及默认值补齐的键单元格 */
    key: CanonicalCell;
    /** 已完成整体、值角色与单格样式继承及默认值补齐的值单元格 */
    value: CanonicalCell;
  }>;
  /** 已将间距简写统一展开为行间距与列间距的映射布局配置 */
  layout: Omit<NonNullable<IRMap['layout']>, 'gap'> & {
    /** 键值对网格的行、列净间距 */
    gap: {
      /** 相邻键值对条目之间的垂直行间距 */
      row: number;
      /** 键列与值列之间的水平列间距 */
      column: number;
    };
  };
};
