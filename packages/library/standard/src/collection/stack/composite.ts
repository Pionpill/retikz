import { defineComposite } from '@retikz/core';
import type { CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import type { output as ZodOutput } from 'zod';

import { compileStack } from './pipeline';
import { StackSchema } from './schema';
import type { IRStack } from './schema';

/** 栈（Stack）复合组件的注册定义，关联 `StackSchema` 输入校验与线性堆叠布局编译流程 */
export const stackDefinition: CompositeDefinition<ZodOutput<typeof StackSchema>, 'standard', 'stack'> = defineComposite<
  'standard',
  'stack',
  ZodOutput<typeof StackSchema>
>({
  namespace: 'standard',
  type: 'stack',
  schema: StackSchema,
  compile: compileStack,
});

/**
 * 创建栈组件声明对象的类型辅助函数，返回输入的浅拷贝以保留原始声明字段与栈底到栈顶顺序
 *
 * @param input 栈组件的声明对象，需包含 `namespace`、`type` 以及 `items`、`data`、`skeleton` 三者之一
 * @returns 浅拷贝后的栈声明对象，嵌套字段与输入共享引用，不在此阶段执行校验或填充默认值
 */
export const createStack = (input: IRStack): IRStack => ({ ...input });

/** 栈复合组件的依赖提供者，供宿主按需注册栈定义及其单元格裁切所需的路径裁切扩展 */
export const stackProvider: CoreDependencyProvider = {
  key: { capability: 'composite', namespace: 'standard', type: 'stack' },
  dependencies: [pathClipProvider.key],
  makeDefinition: () => stackDefinition,
};
