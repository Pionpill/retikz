import type { AnyCompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { ProviderCapability } from '@retikz/core';

/**
 * 为布局复合组件定义创建不可变的依赖提供者，用于向核心编译器注册该布局能力
 *
 * @param definition 待注册的布局复合组件定义
 * @returns 冻结后的复合组件依赖提供者对象
 */
export const createLayoutCompositeProvider = (definition: AnyCompositeDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({
      capability: ProviderCapability.Composite,
      namespace: definition.namespace,
      type: definition.type,
    }),
    makeDefinition: () => definition,
  });
