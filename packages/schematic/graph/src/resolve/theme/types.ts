import type { CanonicalTheme } from '@retikz/core';

import type { GraphDefinitionRegistries } from '../../providers';
import type { IRGraphDefaults, IRGraphRule } from '../../schemas';

/** 单个 Graph 或 Group 作用域声明的局部默认配置与有序规则层 */
export type GraphAuthorLayer = Readonly<{
  /** 当前作用域的局部默认配置 */
  defaults?: IRGraphDefaults;
  /** 当前作用域的有序样式与结构规则 */
  rules?: ReadonlyArray<IRGraphRule>;
}>;

/** 解析单个实体或关系外观时共享的主题与注册表上下文 */
export type GraphMemberAppearanceResolveContext = GraphDefinitionRegistries &
  Readonly<{
    /** 当前位置生效的完整 Core Theme */
    theme: CanonicalTheme;
  }>;
