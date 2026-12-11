import type { CompositeArtifactOf, CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';

import { LAYOUT_NAMESPACE, createLayoutCompositeProvider } from '../_layout';
import { compileFlexLayout } from './pipeline';
import { FlexLayoutArtifactSchema, FlexLayoutSchema } from './schema';
import type { FlexLayoutArtifact, IRFlexLayout } from './schema';

/** 供 `createFlexLayout` 使用的输入配置，省略固定的 `namespace` 与 `type` 字段，其余可选字段在 Schema 解析阶段补全默认值 */
export type InputFlexLayoutConfig = Omit<IRFlexLayout, 'namespace' | 'type'>;

/** Flex 布局的复合组件定义，关联输入校验 Schema、编译管线与编译产物 Schema */
export const flexLayoutDefinition: CompositeDefinition<
  IRFlexLayout,
  typeof LAYOUT_NAMESPACE,
  'flexLayout',
  FlexLayoutArtifact
> = defineComposite({
  namespace: LAYOUT_NAMESPACE,
  type: 'flexLayout',
  schema: FlexLayoutSchema,
  compile: compileFlexLayout,
  artifactSchema: FlexLayoutArtifactSchema,
});

/** Flex 布局经核心编译器处理后产出的完整编译产物类型，封装 `FlexLayoutArtifact` 数据与复合组件元信息 */
export type FlexLayoutCompileArtifact = CompositeArtifactOf<typeof flexLayoutDefinition>;

/**
 * 创建 Flex 布局的源 IR 对象，保留调用方省略的可选字段与简写形式
 *
 * @param input Flex 容器与子项配置，省略的可选字段在 Schema 校验解析时补全默认值
 * @returns 包含布局命名空间与 `flexLayout` 类型的 `IRFlexLayout` 对象
 */
export const createFlexLayout = (input: InputFlexLayoutConfig): IRFlexLayout => ({
  namespace: LAYOUT_NAMESPACE,
  type: 'flexLayout',
  ...input,
});

/** 向核心编译器注册 Flex 布局复合组件的依赖提供器 */
export const flexLayoutProvider: CoreDependencyProvider = createLayoutCompositeProvider(flexLayoutDefinition);
