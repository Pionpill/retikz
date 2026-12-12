import type { IRSector } from '@retikz/standard/shape';
import { sectorProvider, createSector } from '@retikz/standard/shape';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import type { InputShape } from './shared';
import { normalizeShapeInput } from './shared';

/**
 * 在 Vanilla 场景中创建实心扇形或环形扇区的输入配置
 * @description 基于 `IRSector` 保留圆形、椭圆及实心与环形分支并省略固定的 `namespace` 与 `type` 字段，支持路径箭头 `arrow` 简写，并在实心扇形分支为 `center` 开放目标简写（环形分支保留字面坐标约束），供 `shape.sector` 与 `sectorInputEmbedAdapter` 使用
 */
export type InputSector = InputShape<IRSector>;

/**
 * 扇形在 Vanilla 场景中的嵌入适配器
 * @description 在场景归一化阶段展开目标坐标与箭头简写，将输入转为标准扇形复合节点并自动附带扇形编译所需的依赖提供器
 */
export const sectorInputEmbedAdapter: InputEmbedAdapter<InputSector & { id?: string }> = {
  kind: 'standard.sector',
  lower: props => ({
    node: createSector(normalizeShapeInput<IRSector>(props)),
    providerDependencies: { roots: [sectorProvider.key], providers: [sectorProvider] },
  }),
};
