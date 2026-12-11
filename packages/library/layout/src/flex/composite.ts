import type { CompositeArtifactOf, CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';

import { LAYOUT_NAMESPACE, createLayoutCompositeProvider } from '../_layout';
import { compileFlexLayout } from './pipeline';
import { FlexLayoutArtifactSchema, FlexLayoutSchema } from './schema';
import type { FlexLayoutArtifact, IRFlexLayout } from './schema';

/** 创建 FlexLayout 时允许省略固定 discriminator 与可选字段的输入 */
export type InputFlexLayoutConfig = Omit<IRFlexLayout, 'namespace' | 'type'>;

/** Layout FlexLayout 的官方 Core layout-aware composite definition */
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

/** FlexLayout definition 推导出的公开 compile artifact envelope */
export type FlexLayoutCompileArtifact = CompositeArtifactOf<typeof flexLayoutDefinition>;

/** 创建保留省略字段与简写的 FlexLayout 持久化输入
 * @param input 容器与子项配置；静态默认值由 Schema 解析时应用
 * @returns 带 layout 命名空间与容器类型的 Source IR，不修改 input
 */
export const createFlexLayout = (input: InputFlexLayoutConfig): IRFlexLayout => ({
  namespace: LAYOUT_NAMESPACE,
  type: 'flexLayout',
  ...input,
});

/** FlexLayout 的 Core Composite dependency provider */
export const flexLayoutProvider: CoreDependencyProvider = createLayoutCompositeProvider(flexLayoutDefinition);
