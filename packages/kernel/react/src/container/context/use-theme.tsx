import type { IRTheme, ThemeDefinition } from '@retikz/core';
import { mergeDefinedProperties } from '@retikz/foundation';
import type { Context, FC, ReactNode } from 'react';
import { createContext, useContext, useMemo } from 'react';

/** 按字段合并嵌套的主题覆盖配置，未声明字段继续继承上层值 */
export const mergeThemeOverlays = (...layers: ReadonlyArray<IRTheme | undefined>): IRTheme | undefined => {
  const merged = mergeDefinedProperties<IRTheme>(layers);
  return merged.name === undefined && merged.mode === undefined ? undefined : merged;
};

/** React 子树继承的部分主题覆盖上下文 */
export const ThemeContext: Context<IRTheme | undefined> = createContext<IRTheme | undefined>(undefined);

/** 读取最近一层上下文提供的主题覆盖配置 */
export const useTheme = (): IRTheme | undefined => useContext(ThemeContext);

/** 子树 `<Layout>` 可继承的主题风格定义上下文 */
const ThemeDefinitionsContext = createContext<ReadonlyArray<ThemeDefinition> | undefined>(undefined);

/** 读取当前上下文提供的主题风格定义列表 */
export const useThemeDefinitions = (): ReadonlyArray<ThemeDefinition> | undefined =>
  useContext(ThemeDefinitionsContext);

/** 按祖先到局部顺序合并主题风格定义列表，重名检测留给 Core 注册表统一处理 */
export const mergeThemeDefinitions = (
  ambient: ReadonlyArray<ThemeDefinition> | undefined,
  local: ReadonlyArray<ThemeDefinition> | undefined,
): ReadonlyArray<ThemeDefinition> | undefined => {
  if (ambient === undefined) return local;
  if (local === undefined) return ambient;
  return [...ambient, ...local];
};

/** 向子树 `<Layout>` 注入主题覆盖与主题风格定义的属性 */
export type ThemeProviderProps = {
  /** 注入给子树 `<Layout>` 的部分主题覆盖配置 */
  theme?: IRTheme;
  /** 注入给子树 `<Layout>` 的主题风格定义列表 */
  themeDefinitions?: ReadonlyArray<ThemeDefinition>;
  /** 子节点 */
  children?: ReactNode;
};

/** 向后代提供主题上下文的组件 */
export const ThemeProvider: FC<ThemeProviderProps> = props => {
  const { theme, themeDefinitions, children } = props;
  const parentTheme = useTheme();
  const parentThemeDefinitions = useThemeDefinitions();
  const mergedTheme = useMemo(() => mergeThemeOverlays(parentTheme, theme), [parentTheme, theme]);
  const mergedThemeDefinitions = useMemo(
    () => mergeThemeDefinitions(parentThemeDefinitions, themeDefinitions),
    [parentThemeDefinitions, themeDefinitions],
  );

  return (
    <ThemeDefinitionsContext.Provider value={mergedThemeDefinitions}>
      <ThemeContext.Provider value={mergedTheme}>{children}</ThemeContext.Provider>
    </ThemeDefinitionsContext.Provider>
  );
};
