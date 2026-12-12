import type { IRStar } from '@retikz/standard/shape';
import { starProvider, createStar } from '@retikz/standard/shape';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import type { InputShape } from './shared';
import { normalizeShapeInput } from './shared';

/**
 * 在 Vanilla 场景中创建星形的输入配置
 * @description 基于 `IRStar` 保留按绝对内半径或内外半径比例描述内顶点的互斥分支并省略固定的 `namespace` 与 `type` 字段，保留中心字面坐标约束并支持路径箭头 `arrow` 简写，供 `shape.star` 与 `starInputEmbedAdapter` 使用
 */
export type InputStar = InputShape<IRStar>;

/**
 * 星形在 Vanilla 场景中的嵌入适配器
 * @description 在场景归一化阶段归一化中心坐标与路径箭头简写，将输入转为标准星形复合节点并自动附带星形编译所需的依赖提供器
 */
export const starInputEmbedAdapter: InputEmbedAdapter<InputStar & { id?: string }> = {
  kind: 'standard.star',
  lower: props => ({
    node: createStar(normalizeShapeInput<IRStar>(props)),
    providerDependencies: { roots: [starProvider.key], providers: [starProvider] },
  }),
};
