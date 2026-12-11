import { defineComposite } from '@retikz/core';
import type { CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import type { output as ZodOutput } from 'zod';

import { compileTree } from './pipeline';
import { TreeSchema } from './schema';
import type { IRTree } from './schema';

/** 树（Tree）复合组件的注册定义，关联 `TreeSchema` 输入校验与有序子树布局编译流程 */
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

/**
 * 创建树组件声明对象的类型辅助函数，返回输入的浅拷贝以保留原始声明字段与递归子节点结构
 *
 * @param input 树组件的声明对象，需包含 `namespace`、`type` 与 `root`
 * @returns 浅拷贝后的树声明对象，嵌套节点与输入共享引用，不在此阶段执行校验或填充默认值
 */
export const createTree = (input: IRTree): IRTree => ({ ...input });

/** 树复合组件的依赖提供者，供宿主按需注册树定义；树节点和连线直接复用核心内置能力，如需扩展节点形状由宿主按需装配 */
export const treeProvider: CoreDependencyProvider = {
  key: { capability: 'composite', namespace: 'standard', type: 'tree' },
  makeDefinition: () => treeDefinition,
};
