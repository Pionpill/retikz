import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerEllipse } from './pipeline';
import { EllipseSchema } from './schema';
import type { IREllipse } from './schema';

/** 椭圆（`standard:ellipse`）的 Core 复合图形定义，负责按 `EllipseSchema` 校验输入并编译为单一路径 */
export const ellipseDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'ellipse',
  schema: EllipseSchema,
  compile: (source: IREllipse) => ({ children: [lowerEllipse(source)] }),
});

/**
 * 构造带有 `standard` 命名空间与 `'ellipse'` 类型标记的椭圆 IR
 * @param input 省略 `namespace` 与 `type` 的椭圆几何与路径属性
 * @returns 可直接用于 Core 编译的 `IREllipse` 对象
 */
export const createEllipse = (input: ShapeProperties<IREllipse>): IREllipse => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'ellipse',
});

/** 椭圆复合能力的按需依赖提供者，供 Core 编译注册表按 `standard:ellipse` 键延迟加载 `ellipseDefinition` */
export const ellipseProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'ellipse' }),
  makeDefinition: () => ellipseDefinition,
});
