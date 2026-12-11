import type { CanonicalTheme } from '@retikz/core';

import type { IRTableDefaults } from '../../schemas';

/** 表格主题解析器针对当前 Core Theme 返回的稀疏默认样式片段 */
export type TableThemeSource = Readonly<{
  /** 可选的表格级稀疏默认值覆盖 */
  defaults?: IRTableDefaults;
}>;

/** 根据完整 Core Theme 解析表格专属稀疏默认值的扩展定义 */
export type TableThemeDefinition = Readonly<{
  /** 与 Core 生效主题风格同名的唯一注册名称 */
  name: string;
  /**
   * 根据当前位置的完整 Core Theme 解析表格稀疏默认值
   *
   * @param theme 当前生效的规范化 Core 主题
   * @returns 表格稀疏默认样式覆盖片段
   */
  resolve: (theme: CanonicalTheme) => TableThemeSource;
}>;
