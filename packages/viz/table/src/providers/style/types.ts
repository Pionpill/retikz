import type { CanonicalTheme, ThemeMode } from '@retikz/core';

import type { IRTableDefaults } from '../../schemas';
import type { DeepReadonly } from '../../shared';

/** 表格主题样式解析器消费的 Core 主题最小上下文 */
export type TableThemeContext = Pick<CanonicalTheme, 'name' | 'mode' | 'colors'>;

/** 表格默认样式来源层的分类 */
type TableThemeDefaultsLayerKind = 'neutral' | 'style';

/** 参与表格默认样式级联的单层来源记录 */
export type TableThemeDefaultsSource = DeepReadonly<{
  /** 来源层分类 */
  kind: TableThemeDefaultsLayerKind;
  /** 稳定的来源层路径标识 */
  path: string;
  /** 该层贡献的稀疏默认值片段 */
  defaults?: IRTableDefaults;
}>;

/** 表格主题默认样式的完整解析结果 */
export type TableThemeDefaultsResolution = DeepReadonly<{
  /** 可选的生效 Core 主题名称 */
  name?: string;
  /** 当前生效的 Core 明暗主题模式 */
  mode: ThemeMode;
  /** 基线与主题定义合并后的最终稀疏默认值 */
  defaults: IRTableDefaults;
  /** 按实际级联顺序排列的默认样式来源层 */
  layers: ReadonlyArray<TableThemeDefaultsSource>;
}>;
