import type { CanonicalTheme } from '@retikz/core';

import type { IRFlowDefaults } from '../../schemas';

/** 按 Core Theme 名称派生 Flow 布局间距、实体、分组与关系默认配置的主题定义 */
export type FlowThemeDefinition = Readonly<{
  /** 对应的 Core Theme 名称，在 Flow 主题注册表中全局唯一 */
  name: string;
  /** 根据当前生效的完整 Core Theme 计算该主题的 Flow 稀疏默认覆盖 */
  resolve: (theme: CanonicalTheme) => IRFlowDefaults;
}>;
