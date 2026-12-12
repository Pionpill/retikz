import type { AnyCompositeDefinition, CoreProviderContribution } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';

import type { TablesLoweringOptions } from '../types';

/** 单个嵌入表格向宿主声明的运行时依赖输入 */
export type InputTableRuntimeContribution = Readonly<{
  /** 表格编译消费的外部行数据集 */
  data?: ExternalDatasets;
  /** 表格结构、格式化、呈现、视觉编码、主题与数据扩展选项 */
  lowerOptions?: TablesLoweringOptions;
  /** 单元格内嵌 Tier 2 内容所需的额外组合定义 */
  composites?: ReadonlyArray<AnyCompositeDefinition>;
}>;

/** 可由 React 与 Vanilla 宿主统一聚合的表格运行时提供者贡献 */
export type TableRuntimeContribution = CoreProviderContribution;
