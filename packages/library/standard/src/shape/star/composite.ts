import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerStar } from './pipeline';
import { StarSchema } from './schema';
import type { IRStar } from './schema';

/** 星形（`standard:star`）的 Core 复合图形定义，负责按 `StarSchema` 校验输入并编译为单一闭合路径 */
export const starDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'star',
  schema: StarSchema,
  compile: (source: IRStar) => ({ children: [lowerStar(source)] }),
});

/**
 * 构造带有 `standard` 命名空间与 `'star'` 类型标记的星形 IR
 * @param input 省略 `namespace` 与 `type` 的星形几何与路径属性
 * @returns 可直接用于 Core 编译的 `IRStar` 对象
 */
export const createStar = (input: ShapeProperties<IRStar>): IRStar => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'star',
});

/** 星形复合能力的按需依赖提供者，供 Core 编译注册表按 `standard:star` 键延迟加载 `starDefinition` */
export const starProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'star' }),
  makeDefinition: () => starDefinition,
});
