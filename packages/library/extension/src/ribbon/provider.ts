import type { CoreDependencyProvider, CoreProviderContribution, CoreProviderKey } from '@retikz/core';

import { BUILTIN_RIBBON_WIDTH_PROFILES } from './bulge';
import { extensionRibbonCapDefinitions } from './cap';
import { resolveRibbonCapRegistry } from './cap-registry';
import type { RibbonCapDefinition } from './cap-types';
import { createRibbonPathDefinition } from './definition';
import { resolveRibbonWidthProfileRegistry } from './profile-registry';
import type { RibbonWidthProfileDefinition } from './profile-types';

const ribbonKey: CoreProviderKey = { capability: 'path', name: 'ribbon' };

/** 流带依赖提供者在合并多个贡献项时传递的扩展参数 */
export type RibbonProviderParams = Readonly<{
  /** 参与合并的宽度函数定义列表（包含内置与追加定义） */
  profiles: ReadonlyArray<RibbonWidthProfileDefinition>;
  /** 参与合并的自定义端帽定义列表 */
  caps: ReadonlyArray<RibbonCapDefinition>;
}>;

/**
 * 合并多个流带提供者贡献的宽度函数与端帽定义并生成最终路径定义
 * @description 先按对象引用去除重复项，再交由 `createRibbonPathDefinition` 执行名称合法性与冲突校验
 * @param contributions 来自不同来源的流带提供者参数列表
 * @returns 合并后的 `ribbon` 路径定义
 */
const makeRibbonDefinition: CoreDependencyProvider<RibbonProviderParams>['makeDefinition'] = contributions => {
  const profiles = new Set<RibbonWidthProfileDefinition>();
  const caps = new Set<RibbonCapDefinition>();
  for (const params of contributions) {
    for (const profile of params.profiles) profiles.add(profile);
    for (const cap of params.caps) caps.add(cap);
  }
  return createRibbonPathDefinition({ profiles: [...profiles], caps: [...caps] });
};

/**
 * 创建供 Core 依赖解析器装配流带（`ribbon`）路径的提供者贡献项
 * @description 返回的贡献项包含 `ribbon` 路径根依赖及对应的提供者定义，内置全部默认宽度函数与端帽，并可追加自定义扩展；传入 `resolveCoreProviderDependencies` 后完成装配
 * @param options 扩展注册配置，默认为空对象；其中 `profiles` 与 `caps` 均默认为空数组，调用后始终保留全部内置定义
 * @returns 包含 `ribbon` 根依赖与提供者的贡献项对象
 * @throws 当任意宽度函数或端帽名称为空或仅含空白字符、不同宽度函数定义同名，或端帽名称重复时抛出 `RetikzExtensionError`（错误码 `RegistryConflict`）
 */
export const createRibbonProviderContribution = (
  options: Readonly<{
    /**
     * 追加的自定义宽度函数定义列表，不得以不同定义覆盖内置或已注册的同名函数
     * @default []
     */
    profiles?: ReadonlyArray<RibbonWidthProfileDefinition>;
    /**
     * 追加的自定义端帽定义列表，名称不得与内置端帽或其他自定义端帽重复
     * @default []
     */
    caps?: ReadonlyArray<RibbonCapDefinition>;
  }> = {},
): CoreProviderContribution => {
  const profiles = options.profiles ?? [];
  const caps = options.caps ?? [];
  resolveRibbonWidthProfileRegistry(BUILTIN_RIBBON_WIDTH_PROFILES, profiles);
  resolveRibbonCapRegistry(extensionRibbonCapDefinitions, caps);
  const params: RibbonProviderParams = Object.freeze({
    profiles: Object.freeze([...BUILTIN_RIBBON_WIDTH_PROFILES, ...profiles]),
    caps: Object.freeze([...caps]),
  });

  return {
    roots: [ribbonKey],
    providers: [{ key: ribbonKey, params, makeDefinition: makeRibbonDefinition }],
  };
};
