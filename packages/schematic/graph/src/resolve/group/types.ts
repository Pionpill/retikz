import type { IRChild } from '@retikz/core';

import type { IRGraphSurfaceDefaults, IRGroup } from '../../schemas';

/** 解析完成后的规范分组模型 */
export type CanonicalGroup = Readonly<{
  /** 原始分组 IR 输入 */
  source: IRGroup;
  /** 已投影局部上下文、待继续下沉的有序子节点列表 */
  children: ReadonlyArray<IRChild>;
  /** 由当前主题解析得到的分组外框默认外观 */
  shellAppearance: IRGraphSurfaceDefaults;
}>;
