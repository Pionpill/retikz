import type { IRRectangle } from '@retikz/standard/shape';
import { rectangleProvider, createRectangle } from '@retikz/standard/shape';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import type { InputShape } from './shared';
import { normalizeShapeInput } from './shared';

/**
 * 在 Vanilla 场景中创建矩形或正方形的输入配置
 * @description 基于 `IRRectangle` 保留全部互斥几何分支并省略固定的 `namespace` 与 `type` 字段，支持路径箭头 `arrow` 简写，并在对角定位分支为 `corner1` 与 `corner2` 开放目标简写，供 `shape.rectangle` 与 `rectangleInputEmbedAdapter` 使用
 */
export type InputRectangle = InputShape<IRRectangle>;

/**
 * 矩形在 Vanilla 场景中的嵌入适配器
 * @description 在场景归一化阶段展开目标坐标与箭头简写，将输入转为标准矩形复合节点并自动附带矩形编译所需的依赖提供器
 */
export const rectangleInputEmbedAdapter: InputEmbedAdapter<InputRectangle & { id?: string }> = {
  kind: 'standard.rectangle',
  lower: props => ({
    node: createRectangle(normalizeShapeInput<IRRectangle>(props)),
    providerDependencies: { roots: [rectangleProvider.key], providers: [rectangleProvider] },
  }),
};
