import type { CompositeCoreProviderKey, CoreDependencyProvider, IRChild, CompositeDefinition } from '@retikz/core';
import { CompositeBaseSchema, defineComposite } from '@retikz/core';
import { LayoutArtifactRectSchema } from '@retikz/layout';
import type { BoundsRect } from '@retikz/math';
import type { output as ZodOutput } from 'zod';
import { literal } from 'zod';

import { GRAPH_NAMESPACE } from '../../shared';

const GROUP_BODY_ALLOCATION_TYPE = 'group-body-allocation' as const;

const GroupBodyAllocationSchema = CompositeBaseSchema.extend({
  namespace: literal(GRAPH_NAMESPACE),
  type: literal(GROUP_BODY_ALLOCATION_TYPE),
  bounds: LayoutArtifactRectSchema,
});

type IRGroupBodyAllocation = ZodOutput<typeof GroupBodyAllocationSchema>;

const compileGroupBodyAllocation = (source: IRGroupBodyAllocation) => ({
  allocationBounds: source.bounds,
  children: [],
});

/** 仅向布局探测声明分组正文分配边界的内部复合组件定义 */
export const groupBodyAllocationDefinition: CompositeDefinition<
  IRGroupBodyAllocation,
  typeof GRAPH_NAMESPACE,
  typeof GROUP_BODY_ALLOCATION_TYPE
> = defineComposite({
  namespace: GRAPH_NAMESPACE,
  type: GROUP_BODY_ALLOCATION_TYPE,
  schema: GroupBodyAllocationSchema,
  compile: compileGroupBodyAllocation,
});

/** 分组正文分配边界内部复合组件的提供者标识键 */
export const groupBodyAllocationProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GROUP_BODY_ALLOCATION_TYPE,
});

/** 为 Group 提供正文分配边界声明能力的 Core 依赖提供者 */
export const groupBodyAllocationProvider: CoreDependencyProvider = Object.freeze({
  key: groupBodyAllocationProviderKey,
  makeDefinition: () => groupBodyAllocationDefinition,
});

/**
 * 构造一个仅用于向 Group 外框申报正文分配边界的占位子元素
 *
 * @param bounds 分组正文在局部坐标系中的分配矩形
 * @returns 对应的内部复合组件 IR
 */
export const createGroupBodyAllocation = (bounds: Readonly<BoundsRect>): IRChild => ({
  namespace: GRAPH_NAMESPACE,
  type: GROUP_BODY_ALLOCATION_TYPE,
  bounds,
});
