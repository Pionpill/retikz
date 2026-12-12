import type { IRPolygon } from '@retikz/standard/shape';
import { polygonProvider, createPolygon } from '@retikz/standard/shape';
import type { InputEmbedAdapter } from '@retikz/vanilla';

import type { InputShape } from './shared';
import { normalizeShapeInput } from './shared';

/**
 * 在 Vanilla 场景中创建正多边形的输入配置
 * @description 基于 `IRPolygon` 保留按外接圆半径或边长描述尺寸的互斥分支并省略固定的 `namespace` 与 `type` 字段，保留中心字面坐标约束并支持路径箭头 `arrow` 简写，供 `shape.polygon` 与 `polygonInputEmbedAdapter` 使用
 */
export type InputPolygon = InputShape<IRPolygon>;

/**
 * 正多边形在 Vanilla 场景中的嵌入适配器
 * @description 在场景归一化阶段归一化中心坐标与路径箭头简写，将输入转为标准正多边形复合节点并自动附带正多边形编译所需的依赖提供器
 */
export const polygonInputEmbedAdapter: InputEmbedAdapter<InputPolygon & { id?: string }> = {
  kind: 'standard.polygon',
  lower: props => ({
    node: createPolygon(normalizeShapeInput<IRPolygon>(props)),
    providerDependencies: { roots: [polygonProvider.key], providers: [polygonProvider] },
  }),
};
