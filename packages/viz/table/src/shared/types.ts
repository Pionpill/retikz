/**
 * 将对象与数组类型递归映射为只读结构
 *
 * @template T 需要递归转为只读的输入类型
 */
export type DeepReadonly<T> = T extends string | number | boolean | bigint | symbol | null | undefined
  ? T
  : T extends ReadonlyArray<infer TValue>
    ? ReadonlyArray<DeepReadonly<TValue>>
    : T extends object
      ? { readonly [TKey in keyof T]: DeepReadonly<T[TKey]> }
      : T;
