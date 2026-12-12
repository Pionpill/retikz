import type { PathDefinition } from '@retikz/core';
import { definePath } from '@retikz/core';

import { BUILTIN_RIBBON_WIDTH_PROFILES } from './bulge';
import { extensionRibbonCapDefinitions } from './cap';
import { resolveRibbonCapRegistry } from './cap-registry';
import type { RibbonCapDefinition } from './cap-types';
import { compileRibbonPath } from './geometry';
import { RibbonPathSchema } from './path-schema';
import { resolveRibbonWidthProfileRegistry } from './profile-registry';
import type { RibbonWidthProfileDefinition } from './profile-types';
import type { CanonicalRibbonPath } from './resolve';

/**
 * 合并内置与自定义宽度函数、端帽注册表并构建 `ribbon` 路径定义
 * @param profiles 追加的自定义宽度函数定义列表
 * @param caps 追加的自定义端帽定义列表
 * @returns 名称为 `'ribbon'` 的路径定义对象
 */
const createDefinition = (
  profiles: ReadonlyArray<RibbonWidthProfileDefinition>,
  caps: ReadonlyArray<RibbonCapDefinition>,
): PathDefinition<CanonicalRibbonPath> => {
  const capRegistry = resolveRibbonCapRegistry(extensionRibbonCapDefinitions, caps);
  const profileRegistry = resolveRibbonWidthProfileRegistry(BUILTIN_RIBBON_WIDTH_PROFILES, profiles);

  return definePath<CanonicalRibbonPath>({
    name: 'ribbon',
    schema: RibbonPathSchema,
    compile: context => {
      const output = compileRibbonPath(
        context.path,
        {
          appearance: context.appearance,
          round: context.round,
          materializePath: context.materializePath,
          emitHostLabels: context.emitHostLabels,
          resolveHostLabel: context.resolveHostLabel,
          emitBoundaryLabels: context.emitBoundaryLabels,
        },
        profileRegistry,
        capRegistry,
      );
      return output === null ? null : context.wrapOutput(output);
    },
  });
};

/**
 * 预装配内置能力的流带（`ribbon`）路径定义
 * @description 内置 `bulge` 宽度函数以及 `butt`、`square`、`round`、`arc` 四种端帽，可在图的 `paths` 配置中直接装配使用
 */
export const ribbonPathDefinition = createDefinition([], []);

/**
 * 创建流带（`ribbon`）路径定义，在保留全部内置宽度函数与端帽的基础上追加自定义扩展
 * @param options 扩展注册配置，默认为空对象；其中 `profiles` 与 `caps` 均默认为空数组，调用后始终保留全部内置定义
 * @returns 名称为 `'ribbon'` 的路径定义对象，供图在 `paths` 中装配使用
 * @throws 当任意注册名为空或仅含空白字符、不同宽度函数定义使用相同名称，或端帽名称重复时抛出 `RetikzExtensionError`（错误码 `RegistryConflict`）
 */
export const createRibbonPathDefinition = (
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
): PathDefinition<CanonicalRibbonPath> => createDefinition(options.profiles ?? [], options.caps ?? []);
