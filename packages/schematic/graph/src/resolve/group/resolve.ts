import type { CanonicalTheme } from '@retikz/core';
import { DEFAULT_CANONICAL_THEME } from '@retikz/core';

import type { GraphDefinitionRegistries } from '../../providers';
import type { IRGroup } from '../../schemas';
import { resolveGroupChildren } from '../graph';
import { resolveGraphTheme } from '../theme';
import type { CanonicalGroup } from './types';

/**
 * 解析分组的局部上下文与外框主题默认外观，生成规范分组模型
 *
 * @param source 待解析的分组 IR
 * @param options 已解析的 Graph 扩展定义注册表
 * @param theme 当前生效的 Core Theme，默认使用 `DEFAULT_CANONICAL_THEME`
 * @returns 包含原始分组输入、已投影子节点与外框默认外观的规范分组
 */
export const resolveGroup = (
  source: IRGroup,
  options: GraphDefinitionRegistries,
  theme: CanonicalTheme = DEFAULT_CANONICAL_THEME,
): CanonicalGroup => {
  const defaults = resolveGraphTheme(theme, options.graphThemeDefinitions).defaults;
  return {
    source,
    children: resolveGroupChildren(source, options, defaults.block),
    shellAppearance: defaults.group ?? {},
  };
};
