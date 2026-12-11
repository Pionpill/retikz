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
 * 使用内置 bulge 宽度函数与 butt、square、round、arc 端帽的 Ribbon Path
 * @description 需要在当前图的 paths 中显式装配，不自动注册
 */
export const ribbonPathDefinition = createDefinition([], []);

/**
 * 创建包含内置与自定义宽度函数、端帽的 Ribbon Path
 * @param options 扩展注册项，默认 {}；profiles 与 caps 默认 []，仍保留全部内置定义
 * @returns 名称为 ribbon 的 Path，供当前图的 paths 显式装配
 * @throws RetikzExtensionError：注册名为空或全空白、不同宽度函数定义同名，或端帽注册名重复时
 */
export const createRibbonPathDefinition = (
  options: Readonly<{
    /**
     * 追加的宽度函数定义；不能以不同定义覆盖内置或已注册名称
     * @default []
     */
    profiles?: ReadonlyArray<RibbonWidthProfileDefinition>;
    /**
     * 追加的端帽定义；名称不能与内置或其它端帽重复
     * @default []
     */
    caps?: ReadonlyArray<RibbonCapDefinition>;
  }> = {},
): PathDefinition<CanonicalRibbonPath> => createDefinition(options.profiles ?? [], options.caps ?? []);
