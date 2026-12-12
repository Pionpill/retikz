import type { CanonicalTheme } from '@retikz/core';

import type { IRGraphDefaults, IRGraphRule } from '../../schemas';

/** 在当前 Core Theme 下解析完成的 Graph 默认配置与有序规则 */
export type GraphThemeResolution = Readonly<{
  /** 合并完成后的 Graph 局部默认配置 */
  defaults: IRGraphDefaults;
  /** 由内置基线与命名主题共同生成的有序规则列表 */
  rules: ReadonlyArray<IRGraphRule>;
}>;

/** Graph 主题定义相对于内置 Neutral 基线返回的稀疏覆盖片段 */
export type GraphThemeSource = Readonly<{
  /** 可选的局部默认配置覆盖 */
  defaults?: IRGraphDefaults;
  /** 可选的追加有序规则列表 */
  rules?: ReadonlyArray<IRGraphRule>;
}>;

/** 按 Core Theme 名称派生 Graph 默认配置与样式规则的主题定义 */
export type GraphThemeDefinition = Readonly<{
  /** 对应的 Core Theme 名称 */
  name: string;
  /** 根据当前生效的完整 Core Theme 计算该主题的 Graph 默认配置与规则片段 */
  resolve: (theme: CanonicalTheme) => GraphThemeSource;
}>;
