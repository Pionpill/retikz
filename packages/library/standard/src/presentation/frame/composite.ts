import type { CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import { compileFrame } from './pipeline';
import { FrameSchema } from './schema';
import type { IRFrame } from './schema';

/** 创建画框复合图元时的作者输入类型，省略固定的 `namespace` 与 `type` 标识字段 */
export type InputFrameConfig = Omit<IRFrame, 'namespace' | 'type'>;

/** 画框复合图元的核心能力定义，关联校验模式与布局编译入口 */
export const frameDefinition: CompositeDefinition<IRFrame, typeof STANDARD_NAMESPACE, 'frame'> = defineComposite<
  typeof STANDARD_NAMESPACE,
  'frame',
  IRFrame
>({
  namespace: STANDARD_NAMESPACE,
  type: 'frame',
  schema: FrameSchema,
  compile: compileFrame,
});

/**
 * 构造持久化的画框复合图元
 *
 * @param input 画框的正文节点、可选标题、边框样式与作用域配置
 * @returns 附带标准命名空间与 `'frame'` 类型标识的画框复合图元
 */
export const createFrame = (input: InputFrameConfig): IRFrame => ({
  namespace: STANDARD_NAMESPACE,
  type: 'frame',
  ...input,
});

/** 向核心编译管线注册画框复合图元的依赖提供器 */
export const frameProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: frameDefinition.namespace, type: frameDefinition.type }),
  makeDefinition: () => frameDefinition,
});
