import type { ValueOf } from '@retikz/foundation';

/** Theme 明暗环境的闭合取值 */
export const ThemeMode = {
  Light: 'light',
  Dark: 'dark',
} as const;

export type ThemeMode = ValueOf<typeof ThemeMode>;

/** 可持久化的开放主题风格名称 */
export type ThemeName = string;

/** 可 JSON 序列化的 CSS 颜色字符串 */
export type CssColorValue = string;

/**
 * 至少包含一个元素的只读数组类型
 * @template T 数组元素类型
 */
export type NonEmptyReadonlyArray<T> = readonly [T, ...Array<T>];

/** 跨领域共享的语义颜色角色集合 */
export type CoreSemanticColors = Readonly<{
  /** 错误状态颜色 */
  error: CssColorValue;
  /** 成功状态颜色 */
  success: CssColorValue;
  /** 警告状态颜色 */
  warning: CssColorValue;
  /** 低强调辅助线或引导元素颜色 */
  guide: CssColorValue;
}>;

/** 当前主题解析后的共享语义色与分类调色板 */
export type CanonicalThemeColors = Readonly<{
  /** 跨领域共享的语义颜色角色 */
  semantic: CoreSemanticColors;
  /** 当前生效的非空分类调色板 */
  categorical: NonEmptyReadonlyArray<CssColorValue>;
}>;

/** 编译期间当前作用域生效的完整只读主题 */
export type CanonicalTheme = Readonly<{
  /** 当前主题风格名称 */
  name?: ThemeName;
  /** 当前明暗模式 */
  mode: ThemeMode;
  /** 解析后的共享语义色与分类调色板 */
  colors: CanonicalThemeColors;
}>;
