import { RetikzCoreError, RetikzCoreErrorCode } from '../../error';

declare const contextValue: unique symbol;

/** 由提供者与消费者共享的类型化子树键，按实例身份匹配 */
export type CompositeContextKey<TValue> = Readonly<{ [contextValue]: (value: TValue) => TValue }>;

const keys = new WeakSet<object>();

/** 创建独立的子树键；标签仅用于诊断，不用于查找或注册 */
export const createCompositeContextKey = <TValue>(label: string): CompositeContextKey<TValue> => {
  if (typeof label !== 'string' || !label.trim())
    throw new RetikzCoreError(
      RetikzCoreErrorCode.ContractViolation,
      'Composite context key requires a nonblank label.',
    );
  const key = Object.freeze({ toString: () => label }) as unknown as CompositeContextKey<TValue>;
  keys.add(key);
  return key;
};

/** @internal 编译器跨包边界校验键的真实身份 */
export const assertCompositeContextKey = (key: object): void => {
  if (!keys.has(key))
    throw new RetikzCoreError(RetikzCoreErrorCode.ContractViolation, 'Invalid composite context key.');
};
