import type { CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';

import { STANDARD_NAMESPACE } from '../../_shared';
import { evaluateSurface } from './pipeline';
import { SURFACE_TYPE } from './schema';
import { SurfaceSchema } from './schema';
import type { IRSurface } from './schema';

/** 承托面板复合节点的标准定义，声明其输入校验规则与测量编译入口 */
export const surfaceDefinition: CompositeDefinition<IRSurface, typeof STANDARD_NAMESPACE, typeof SURFACE_TYPE> =
  defineComposite<typeof STANDARD_NAMESPACE, 'surface', IRSurface>({
    namespace: STANDARD_NAMESPACE,
    type: SURFACE_TYPE,
    schema: SurfaceSchema,
    compile: evaluateSurface,
  });

/**
 * 构造标准承托面板的 IR 节点对象，返回输入配置的浅拷贝
 *
 * @param input 完整的承托面板 IR 配置
 * @returns 可用于文档树或序列化的承托面板 IR 对象
 */
export const createSurface = (input: IRSurface): IRSurface => ({ ...input });

/** 用于向编译器依赖注册表提供承托面板复合节点定义的依赖提供器，声明对路径裁剪能力的依赖 */
export const surfaceProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: surfaceDefinition.namespace, type: surfaceDefinition.type }),
  dependencies: Object.freeze([pathClipProvider.key]),
  makeDefinition: () => surfaceDefinition,
});
