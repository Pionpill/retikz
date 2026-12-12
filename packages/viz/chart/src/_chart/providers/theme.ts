import type { CanonicalTheme } from '@retikz/core';
import { ZodError } from 'zod';

import { RetikzChartError, RetikzChartErrorCode } from '../../error';
import type { ChartThemeDefinition } from '../contract';
import { ChartThemeDefinitionSchema } from '../schemas';

const pathOf = (prefix: ReadonlyArray<string | number>, error: ZodError): ReadonlyArray<string | number> => {
  const issue = error.issues.at(0);
  const issuePath = (issue?.path ?? []).map(segment => (typeof segment === 'symbol' ? String(segment) : segment));
  const unknownKey = issue?.code === 'unrecognized_keys' ? issue.keys.at(0) : undefined;

  return unknownKey === undefined
    ? [...prefix, ...issuePath]
    : [...prefix, ...issuePath, typeof unknownKey === 'symbol' ? String(unknownKey) : unknownKey];
};

const invalidThemeDefinition = (error: ZodError): RetikzChartError =>
  new RetikzChartError({
    code: RetikzChartErrorCode.ProviderRegistryInvalid,
    message: 'Chart theme definition has an invalid declaration',
    details: { path: pathOf(['themes'], error) },
    cause: error,
  });

/**
 * 校验单个命名 Chart 主题定义的结构合法性
 * @param theme 待校验的 Chart 主题定义
 * @param recipes 当前活跃配方索引（预留参数）
 * @returns 经 `ChartThemeDefinitionSchema` 校验后的主题定义
 * @throws {RetikzChartError} 当主题声明不符合 schema 时抛出 `CHART_PROVIDER_REGISTRY_INVALID`
 */
export const parseChartThemeDefinition = (
  theme: ChartThemeDefinition,
  recipes: ReadonlyMap<string, unknown>,
): ChartThemeDefinition => {
  void recipes;

  try {
    return ChartThemeDefinitionSchema.parse(theme);
  } catch (error) {
    if (error instanceof ZodError) throw invalidThemeDefinition(error);
    throw error;
  }
};

/**
 * 校验所有已注册命名主题的 `base` 依赖完整性与无环性
 * @param themes 已注册的命名主题索引
 * @throws {RetikzChartError} 当父主题缺失或继承链存在循环时抛出
 */
export const assertChartThemeBases = (themes: ReadonlyMap<string, ChartThemeDefinition>): void => {
  for (const theme of themes.values()) {
    const visiting = new Set<string>();
    let current: string | undefined = theme.name;

    while (current !== undefined) {
      if (visiting.has(current)) {
        throw new RetikzChartError({
          code: RetikzChartErrorCode.ProviderThemeCycle,
          message: `Chart theme inheritance cycle detected at "${current}"`,
          details: { path: ['themes', theme.name, 'base'], theme: current },
        });
      }

      visiting.add(current);
      const definition = themes.get(current);
      if (definition === undefined) {
        throw new RetikzChartError({
          code: RetikzChartErrorCode.ProviderDependencyMissing,
          message: `Chart theme "${theme.name}" references unknown base "${current}"`,
          details: { path: ['themes', theme.name, 'base'], base: current },
        });
      }

      current = definition.base;
    }
  }
};

const chartThemeChainOf = (
  name: string,
  themes: ReadonlyMap<string, ChartThemeDefinition>,
  path: ReadonlyArray<string | number>,
): ReadonlyArray<ChartThemeDefinition> => {
  const chain: Array<ChartThemeDefinition> = [];
  const visiting = new Set<string>();
  let current: string | undefined = name;

  while (current !== undefined) {
    if (visiting.has(current)) {
      throw new RetikzChartError({
        code: RetikzChartErrorCode.ProviderThemeCycle,
        message: `Chart theme inheritance cycle detected at "${current}"`,
        details: { path },
      });
    }

    visiting.add(current);
    const definition = themes.get(current);
    if (definition === undefined) {
      throw new RetikzChartError({
        code: RetikzChartErrorCode.ProviderDefinitionUnknown,
        message: `Chart theme "${current}" is not registered`,
        details: { path },
      });
    }

    chain.unshift(definition);
    current = definition.base;
  }

  return chain;
};

/**
 * 按 Core 主题名称从祖先到当前主题顺序展开适用的 Chart 主题继承链
 * @param theme 当前生效的 Core 规范化主题
 * @param themes 当前编译边界已注册的命名主题索引
 * @returns 未命名主题时返回空数组；否则返回从根父主题到目标主题的有序定义列表
 * @throws {RetikzChartError} 当目标主题或其父主题未注册，或继承链存在循环时抛出
 */
export const chartThemeDefinitionsOf = (
  theme: CanonicalTheme,
  themes: ReadonlyMap<string, ChartThemeDefinition>,
): ReadonlyArray<ChartThemeDefinition> => {
  if (theme.name === undefined) return [];
  return chartThemeChainOf(theme.name, themes, ['theme', 'name']);
};
