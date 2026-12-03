import type { CoreSemanticColors, CssColorValue, NonEmptyReadonlyArray, ThemeMode } from '../shared';

/** 主题解析函数接收的环境上下文 */
export type ThemeResolveContext = Readonly<{
  /** 当前主题的明暗模式 */
  mode: ThemeMode;
}>;

/** 主题相对当前明暗模式默认颜色的稀疏覆盖 */
export type ThemeColorOverrides = Readonly<{
  /** 跨领域语义颜色的逐角色覆盖 */
  semantic?: Readonly<Partial<CoreSemanticColors>>;
  /** 显式提供时整体替换默认分类调色板 */
  categorical?: NonEmptyReadonlyArray<CssColorValue>;
}>;

/** 可注册的主题样式定义 */
export type ThemeDefinition = Readonly<{
  /** 供主题声明引用的名称 */
  name: string;
  /** 根据当前明暗模式返回相对默认颜色的稀疏覆盖 */
  resolve: (context: ThemeResolveContext) => ThemeColorOverrides;
}>;

/**
 * 声明主题定义，提供静态类型检查
 * @param definition 主题名称与颜色解析函数
 * @returns 原样返回主题定义
 */
export const defineTheme = (definition: ThemeDefinition): ThemeDefinition => definition;
