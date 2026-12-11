/** 安全写入普通对象属性，仅对 `__proto__` 使用 defineProperty */
const setPlainProperty = (target: Record<string, unknown>, key: string, value: unknown): void => {
  if (key === '__proto__') {
    Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true });
    return;
  }

  target[key] = value;
};

/**
 * 递归剥离普通对象中值为 `undefined` 的自身可枚举属性，使归一化后的 IR 严格满足 JSON 契约
 * @description 无 `undefined` 键的子树走严格零分配快路径并保持原引用；不修改输入，不改动数组长度与元素 `undefined`，对稀疏数组、循环引用与非 plain 实例原样保留交下游校验报告
 * @template T 待清理的数据类型
 * @param value 待清理的值
 * @returns 剥离显式 `undefined` 对象键后的等价数据；无变更时返回原引用
 */
export const pruneUndefinedPlainProperties = <T>(value: T): T => {
  let ancestors: Set<object> | undefined;

  const visit = (current: unknown): unknown => {
    if (current === null || typeof current !== 'object') return current;
    if (ancestors?.has(current)) return current;

    let tracksChildren = false;

    try {
      if (Array.isArray(current)) {
        if (Object.getPrototypeOf(current) !== Array.prototype) return current;

        let output: Array<unknown> | undefined;

        for (let index = 0; index < current.length; index += 1) {
          if (!(index in current)) return current;

          const item: unknown = current[index];
          let nextItem: unknown = item;
          if (item !== null && typeof item === 'object') {
            if (!tracksChildren) {
              ancestors ??= new Set();
              ancestors.add(current);
              tracksChildren = true;
            }
            nextItem = visit(item);
          }

          if (output === undefined) {
            if (!Object.is(nextItem, item)) {
              output = current.slice(0, index);
              output.push(nextItem);
            }
          } else {
            output.push(nextItem);
          }
        }

        return output === undefined ? current : output;
      }

      const prototype: unknown = Object.getPrototypeOf(current);
      if (prototype !== Object.prototype && prototype !== null) return current;

      const record = current as Record<string, unknown>;
      let output: Record<string, unknown> | undefined;

      const allocateBefore = (stopKey: string): Record<string, unknown> => {
        const cloned = (prototype === null ? Object.create(null) : {}) as Record<string, unknown>;
        for (const prevKey in record) {
          if (prevKey === stopKey) break;
          if (prototype !== null && !Object.hasOwn(record, prevKey)) continue;
          setPlainProperty(cloned, prevKey, record[prevKey]);
        }
        return cloned;
      };

      for (const key in record) {
        if (prototype !== null && !Object.hasOwn(record, key)) continue;

        const member = record[key];
        if (member === undefined) {
          output ??= allocateBefore(key);
          continue;
        }

        let nextMember: unknown = member;
        if (member !== null && typeof member === 'object') {
          if (!tracksChildren) {
            ancestors ??= new Set();
            ancestors.add(current);
            tracksChildren = true;
          }
          nextMember = visit(member);
        }

        if (output === undefined) {
          if (!Object.is(nextMember, member)) {
            output = allocateBefore(key);
            setPlainProperty(output, key, nextMember);
          }
        } else {
          setPlainProperty(output, key, nextMember);
        }
      }

      return output === undefined ? current : output;
    } finally {
      if (tracksChildren) ancestors?.delete(current);
    }
  };

  return visit(value) as T;
};
