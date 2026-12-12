import type { IRArc } from '@retikz/standard/shape';
import { arcProvider, createArc } from '@retikz/standard/shape';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import type { InputShape } from './shared';
import { normalizeShapeInput } from './shared';

/**
 * 在 Vanilla 场景中创建圆弧或椭圆弧的输入配置
 * @description 基于 `IRArc` 省略固定的 `namespace` 与 `type` 字段，并为中心目标 `center` 与路径箭头 `arrow` 开放 Vanilla 简写，供 `shape.arc` 与 `arcInputEmbedAdapter` 使用
 */
export type InputArc = InputShape<IRArc>;

/**
 * 圆弧在 Vanilla 场景中的嵌入适配器
 * @description 在场景归一化阶段展开目标坐标与箭头简写，将输入转为标准圆弧复合节点并自动附带圆弧编译所需的依赖提供器
 */
export const arcInputEmbedAdapter: InputEmbedAdapter<InputArc & { id?: string }> = {
  kind: 'standard.arc',
  lower: props => ({
    node: createArc(normalizeShapeInput<IRArc>(props)),
    providerDependencies: { roots: [arcProvider.key], providers: [arcProvider] },
  }),
};
