import type { CompositeInputScope } from '@retikz/core';

/** 随子项声明保留的局部绑定，不捕获祖先环境 */
export type ProvidedInputs = CompositeInputScope & {
  readonly provided?: ReadonlyMap<object, unknown>;
  readonly transparentScope?: true;
};

/** 仅在进入提供值的分支时创建环境节点 */
export type ContextBindings = { values: ReadonlyMap<object, unknown>; parent?: ContextBindings };
export type ContextObserver = (key: object, binding: ContextBindings | undefined) => void;
export type ContextEnvironment = { bindings?: ContextBindings; observe?: ContextObserver };

export const enterContext = (
  parent?: ContextEnvironment,
  provided?: ReadonlyMap<object, unknown>,
): ContextEnvironment | undefined =>
  provided === undefined
    ? parent
    : { bindings: { values: provided, parent: parent?.bindings }, observe: parent?.observe };

export const findBinding = (env: ContextEnvironment | undefined, key: object): ContextBindings | undefined => {
  for (let binding = env?.bindings; binding; binding = binding.parent) if (binding.values.has(key)) return binding;
  return undefined;
};

/** 缓存命中也必须让外围测量看到其实际依赖 */
export const readBinding = (env: ContextEnvironment | undefined, key: object): unknown => {
  const binding = findBinding(env, key);
  env?.observe?.(key, binding);
  return binding?.values.get(key);
};

/** 核对缓存结果从入口环境读取的有效值，不比较未消费的上下文 */
export const contextReadsMatch = (
  env: ContextEnvironment | undefined,
  reads?: ReadonlyMap<object, unknown>,
): boolean => {
  if (reads) {
    for (const [key, expected] of reads) {
      if (!Object.is(findBinding(env, key)?.values.get(key), expected)) return false;
    }
  }
  return true;
};
