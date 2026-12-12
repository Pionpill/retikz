import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerCircle } from './pipeline';
import { CircleSchema } from './schema';
import type { IRCircle } from './schema';

/** 圆形（`standard:circle`）的 Core 复合图形定义，负责按 `CircleSchema` 校验输入并编译为单一路径 */
export const circleDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'circle',
  schema: CircleSchema,
  compile: (source: IRCircle) => ({ children: [lowerCircle(source)] }),
});

/**
 * 构造带有 `standard` 命名空间与 `'circle'` 类型标记的圆形 IR
 * @param input 省略 `namespace` 与 `type` 的圆形几何与路径属性
 * @returns 可直接用于 Core 编译的 `IRCircle` 对象
 */
export const createCircle = (input: ShapeProperties<IRCircle>): IRCircle => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'circle',
});

/** 圆形复合能力的按需依赖提供者，供 Core 编译注册表按 `standard:circle` 键延迟加载 `circleDefinition` */
export const circleProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'circle' }),
  makeDefinition: () => circleDefinition,
});
