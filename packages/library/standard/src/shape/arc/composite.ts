import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerArc } from './pipeline';
import { ArcSchema } from './schema';
import type { IRArc } from './schema';

/** 圆弧（`standard:arc`）的 Core 复合图形定义，负责按 `ArcSchema` 校验输入并编译为单一路径 */
export const arcDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'arc',
  schema: ArcSchema,
  compile: (source: IRArc) => ({ children: [lowerArc(source)] }),
});

/**
 * 构造带有 `standard` 命名空间与 `'arc'` 类型标记的圆弧 IR
 * @param input 省略 `namespace` 与 `type` 的圆弧几何与路径属性
 * @returns 可直接用于 Core 编译的 `IRArc` 对象
 */
export const createArc = (input: ShapeProperties<IRArc>): IRArc => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'arc',
});

/** 圆弧复合能力的按需依赖提供者，供 Core 编译注册表按 `standard:arc` 键延迟加载 `arcDefinition` */
export const arcProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'arc' }),
  makeDefinition: () => arcDefinition,
});
