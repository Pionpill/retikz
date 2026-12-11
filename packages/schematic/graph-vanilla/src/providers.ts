import type { AnyCoreDependencyProvider, CoreProviderKey } from '@retikz/core';
import type { GraphDefinitionOptions } from '@retikz/graph';
import { createGraphProviders } from '@retikz/graph';

import { RetikzGraphVanillaError, RetikzGraphVanillaErrorCode } from './errors';

const sameProviderKey = (left: CoreProviderKey, right: CoreProviderKey): boolean =>
  left.capability === right.capability &&
  ('namespace' in left ? left.namespace : undefined) === ('namespace' in right ? right.namespace : undefined) &&
  ('type' in left ? left.type : undefined) === ('type' in right ? right.type : undefined) &&
  ('name' in left ? left.name : undefined) === ('name' in right ? right.name : undefined);

const providerLabelOf = (key: CoreProviderKey): string =>
  'namespace' in key ? `${key.namespace}.${key.type}` : `${key.capability}.${key.name}`;

const hasDefinitionOptions = (options: GraphDefinitionOptions): boolean =>
  options.entityRoles !== undefined ||
  options.entityKinds !== undefined ||
  options.entityPredicates !== undefined ||
  options.relationRoles !== undefined ||
  options.relationKinds !== undefined ||
  options.relationPredicates !== undefined ||
  options.graphThemeDefinitions !== undefined;

/**
 * 从配置对象中提取 Graph 自定义扩展定义字段，供依赖提供者装配使用
 *
 * @param props 包含扩展定义字段的配置对象
 * @returns 仅包含实体、关系与主题扩展定义字段的新对象
 */
export const graphDefinitionOptionsOf = (props: GraphDefinitionOptions): GraphDefinitionOptions => ({
  entityRoles: props.entityRoles,
  entityKinds: props.entityKinds,
  entityPredicates: props.entityPredicates,
  relationRoles: props.relationRoles,
  relationKinds: props.relationKinds,
  relationPredicates: props.relationPredicates,
  graphThemeDefinitions: props.graphThemeDefinitions,
});

/**
 * 以指定 Graph 复合组件提供者为根，按依赖图收集完整的 Core 依赖提供者集合
 *
 * @param rootKey 根提供者标识键
 * @param options 可选的自定义 Graph 扩展定义配置，默认为空对象
 * @param childRoots 额外需要一并纳入的嵌套子提供者标识键列表，默认为空数组
 * @returns 包含去重根键列表与完整传递依赖提供者的贡献对象
 * @throws {RetikzGraphVanillaError} 根提供者或传递依赖缺失时抛出 `GRAPH_VANILLA_PROVIDER_MISSING` 或 `GRAPH_VANILLA_PROVIDER_DEPENDENCY_MISSING`
 */
export const createGraphProviderDependencies = (
  rootKey: CoreProviderKey,
  options: GraphDefinitionOptions = {},
  childRoots: ReadonlyArray<CoreProviderKey> = [],
) => {
  const providers = hasDefinitionOptions(options) ? createGraphProviders(options) : createGraphProviders();
  const output: Array<AnyCoreDependencyProvider> = [];
  const visited = new Set<AnyCoreDependencyProvider>();

  const visit = (provider: AnyCoreDependencyProvider): void => {
    if (visited.has(provider)) return;

    visited.add(provider);
    output.push(provider);

    for (const dependency of provider.dependencies ?? []) {
      const candidate = providers.find(entry => sameProviderKey(entry.key, dependency));
      if (candidate === undefined) {
        const label = providerLabelOf(dependency);
        throw new RetikzGraphVanillaError({
          code: RetikzGraphVanillaErrorCode.ProviderDependencyMissing,
          message: `Graph provider catalog is missing dependency '${label}'.`,
          details: { dependency: label },
        });
      }

      visit(candidate);
    }
  };

  const roots = [rootKey, ...childRoots];
  for (const key of roots) {
    const root = providers.find(provider => sameProviderKey(provider.key, key));
    if (root === undefined) {
      const provider = providerLabelOf(key);
      throw new RetikzGraphVanillaError({
        code: RetikzGraphVanillaErrorCode.ProviderMissing,
        message: `Graph provider catalog is missing provider '${provider}'.`,
        details: { provider },
      });
    }

    visit(root);
  }

  return {
    roots,
    providers: output,
  };
};
