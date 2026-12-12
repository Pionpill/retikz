import type { IRCircle } from '@retikz/standard/shape';
import { circleProvider, createCircle } from '@retikz/standard/shape';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import type { InputShape } from './shared';
import { normalizeShapeInput } from './shared';

/**
 * 在 Vanilla 场景中创建圆形或局部圆弧的输入配置
 * @description 基于 `IRCircle` 保留全部互斥几何分支并省略固定的 `namespace` 与 `type` 字段，支持路径箭头 `arrow` 简写，且在圆心定位分支为 `center` 开放目标简写，供 `shape.circle` 与 `circleInputEmbedAdapter` 使用
 */
export type InputCircle = InputShape<IRCircle>;

/**
 * 圆形在 Vanilla 场景中的嵌入适配器
 * @description 在场景归一化阶段展开目标坐标与箭头简写，将输入转为标准圆形复合节点并自动附带圆形编译所需的依赖提供器
 */
export const circleInputEmbedAdapter: InputEmbedAdapter<InputCircle & { id?: string }> = {
  kind: 'standard.circle',
  lower: props => ({
    node: createCircle(normalizeShapeInput<IRCircle>(props)),
    providerDependencies: { roots: [circleProvider.key], providers: [circleProvider] },
  }),
};
