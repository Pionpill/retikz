import type { CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import type { output as ZodOutput } from 'zod';

import { compileMatrix } from './pipeline';
import { MatrixSchema } from './schema';
import type { IRMatrix } from './schema';

/** 矩阵（Matrix）复合组件的注册定义，关联 `MatrixSchema` 输入校验与共享行列轨道的矩形布局编译流程 */
export const matrixDefinition: CompositeDefinition<
  ZodOutput<typeof MatrixSchema>,
  'standard',
  'matrix'
> = defineComposite<'standard', 'matrix', ZodOutput<typeof MatrixSchema>>({
  namespace: 'standard',
  type: 'matrix',
  schema: MatrixSchema,
  compile: compileMatrix,
});

/**
 * 创建矩阵组件声明对象的类型辅助函数，返回输入的浅拷贝以保留原始声明字段
 *
 * @param input 矩阵组件的声明对象，需包含 `namespace`、`type` 以及 `items`、`data`、`skeleton` 三者之一
 * @returns 浅拷贝后的矩阵声明对象，嵌套字段与输入共享引用，不在此阶段执行校验或填充默认值
 */
export const createMatrix = (input: IRMatrix): IRMatrix => ({ ...input });

/** 矩阵复合组件的依赖提供者，供宿主按需注册矩阵定义及其单元格裁切所需的路径裁切扩展 */
export const matrixProvider: CoreDependencyProvider = {
  key: { capability: 'composite', namespace: 'standard', type: 'matrix' },
  dependencies: [pathClipProvider.key],
  makeDefinition: () => matrixDefinition,
};
