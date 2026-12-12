import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerRectangle } from './pipeline';
import { RectangleSchema } from './schema';
import type { IRRectangle } from './schema';

/** 矩形（`standard:rectangle`）的 Core 复合图形定义，负责按 `RectangleSchema` 校验输入并编译为单一路径 */
export const rectangleDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'rectangle',
  schema: RectangleSchema,
  compile: (source: IRRectangle) => ({ children: [lowerRectangle(source)] }),
});

/**
 * 构造带有 `standard` 命名空间与 `'rectangle'` 类型标记的矩形 IR
 * @param input 省略 `namespace` 与 `type` 的矩形几何与路径属性
 * @returns 可直接用于 Core 编译的 `IRRectangle` 对象
 */
export const createRectangle = (input: ShapeProperties<IRRectangle>): IRRectangle => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'rectangle',
});

/** 矩形复合能力的按需依赖提供者，供 Core 编译注册表按 `standard:rectangle` 键延迟加载 `rectangleDefinition` */
export const rectangleProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'rectangle' }),
  makeDefinition: () => rectangleDefinition,
});
