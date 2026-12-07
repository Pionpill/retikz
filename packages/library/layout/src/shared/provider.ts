import type { AnyCompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { ProviderCapability } from '@retikz/core';

/** 为内置 Layout CompositeDefinition 构造冻结的 CoreDependencyProvider */
export const createLayoutCompositeProvider = (definition: AnyCompositeDefinition): CoreDependencyProvider =>
  Object.freeze({
    key: Object.freeze({
      capability: ProviderCapability.Composite,
      namespace: definition.namespace,
      type: definition.type,
    }),
    makeDefinition: () => definition,
  });
