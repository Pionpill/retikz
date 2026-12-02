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

/** 从 adapter props 提取只供 provider dataset 使用的 Graph definitions */
export const graphDefinitionOptionsOf = (props: GraphDefinitionOptions): GraphDefinitionOptions => ({
  entityRoles: props.entityRoles,
  entityKinds: props.entityKinds,
  entityPredicates: props.entityPredicates,
  relationRoles: props.relationRoles,
  relationKinds: props.relationKinds,
  relationPredicates: props.relationPredicates,
  graphThemeDefinitions: props.graphThemeDefinitions,
});

/** 创建以指定 Graph semantic provider 为根的完整依赖贡献 */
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
