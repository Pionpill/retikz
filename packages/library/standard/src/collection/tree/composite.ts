import { defineComposite } from '@retikz/core';
import type { CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import type { output as ZodOutput } from 'zod';

import { compileTree } from './pipeline';
import { TreeSchema } from './schema';
import type { IRTree } from './schema';

/** Tree 的布局感知编译定义 */
export const treeDefinition: CompositeDefinition<ZodOutput<typeof TreeSchema>, 'standard', 'tree'> = defineComposite<
  'standard',
  'tree',
  ZodOutput<typeof TreeSchema>
>({
  namespace: 'standard',
  type: 'tree',
  schema: TreeSchema,
  compile: compileTree,
});

/** 保留作者稀疏字段与有序递归结构 */
export const createTree = (input: IRTree): IRTree => ({ ...input });

/** Tree 复用 Core 内置节点和路径，扩展形状由宿主装配 */
export const treeProvider: CoreDependencyProvider = {
  key: { capability: 'composite', namespace: 'standard', type: 'tree' },
  makeDefinition: () => treeDefinition,
};
