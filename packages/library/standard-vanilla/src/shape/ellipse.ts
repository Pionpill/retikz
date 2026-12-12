import type { IREllipse } from '@retikz/standard/shape';
import { ellipseProvider, createEllipse } from '@retikz/standard/shape';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import type { InputShape } from './shared';
import { normalizeShapeInput } from './shared';

/**
 * 在 Vanilla 场景中创建椭圆或局部椭圆弧的输入配置
 * @description 基于 `IREllipse` 保留全部互斥几何分支并省略固定的 `namespace` 与 `type` 字段，支持路径箭头 `arrow` 简写，且在中心定位分支为 `center` 开放目标简写，供 `shape.ellipse` 与 `ellipseInputEmbedAdapter` 使用
 */
export type InputEllipse = InputShape<IREllipse>;

/**
 * 椭圆在 Vanilla 场景中的嵌入适配器
 * @description 在场景归一化阶段展开目标坐标与箭头简写，将输入转为标准椭圆复合节点并自动附带椭圆编译所需的依赖提供器
 */
export const ellipseInputEmbedAdapter: InputEmbedAdapter<InputEllipse & { id?: string }> = {
  kind: 'standard.ellipse',
  lower: props => ({
    node: createEllipse(normalizeShapeInput<IREllipse>(props)),
    providerDependencies: { roots: [ellipseProvider.key], providers: [ellipseProvider] },
  }),
};
