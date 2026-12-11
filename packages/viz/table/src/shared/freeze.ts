/**
 * 递归原位冻结对象树并保留其静态类型
 *
 * @template T 待冻结的数据类型
 * @param value 待冻结的值；原始值或已冻结对象直接原样返回
 * @returns 已冻结的同一引用
 */
export const deepFreeze = <T>(value: T): T => {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;

  for (const child of Object.values(value)) deepFreeze(child);

  return Object.freeze(value);
};
