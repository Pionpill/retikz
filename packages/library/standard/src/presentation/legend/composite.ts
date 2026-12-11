import type { CompositeDefinition, CoreDependencyProvider, CompositeArtifactOf } from '@retikz/core';
import { defineComposite } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import { compileLegend } from './pipeline';
import { LegendArtifactSchema, LegendSchema } from './schema';
import type { IRLegend, LegendArtifact } from './schema';

/** 调用 `createLegend` 创建图例时的输入配置，省略固定的 `namespace` 与 `type` 标识字段 */
export type InputLegendConfig = Omit<IRLegend, 'namespace' | 'type'>;

/** 图例复合节点的标准定义，声明其输入校验规则、编译管线与输出布局产物结构 */
export const legendDefinition: CompositeDefinition<IRLegend, typeof STANDARD_NAMESPACE, 'legend', LegendArtifact> =
  defineComposite({
    namespace: STANDARD_NAMESPACE,
    type: 'legend',
    schema: LegendSchema,
    compile: compileLegend,
    artifactSchema: LegendArtifactSchema,
  });

/** 由 `legendDefinition` 推导的图例编译产物外层封装类型 */
export type LegendCompileArtifact = CompositeArtifactOf<typeof legendDefinition>;

/**
 * 构造标准图例的 IR 节点对象，自动填充 `namespace` 与 `type` 标识字段
 *
 * @param input 除命名空间与节点类型外的图例配置
 * @returns 可直接用于文档树或序列化的图例 IR 对象
 */
export const createLegend = (input: InputLegendConfig): IRLegend => ({
  namespace: STANDARD_NAMESPACE,
  type: 'legend',
  ...input,
});

/** 用于向编译器依赖注册表提供图例复合节点定义的依赖提供器 */
export const legendProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: legendDefinition.namespace, type: legendDefinition.type }),
  makeDefinition: () => legendDefinition,
});
