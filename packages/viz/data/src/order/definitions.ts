import { createReadonlyMap } from '@retikz/foundation';

import { RetikzDataError } from '../error';
import { BuiltinCategoryOrderMode } from '../model';
import { freezeDefinitions } from '../shared';
import type { FieldOrderContext, FieldOrderDefinition } from './contract';
import { defineFieldOrder } from './contract';

/** 按固定文本序与任意长度 ASCII 整数片段比较类别，不改写原始值 */
const compareNatural = (a: string | number, b: string | number): number => {
  const left = String(a).match(/[0-9]+|[^0-9]+/g) ?? [];
  const right = String(b).match(/[0-9]+|[^0-9]+/g) ?? [];
  for (let index = 0; index < Math.min(left.length, right.length); index++) {
    const aPart = left[index];
    const bPart = right[index];
    const aNumeric = /^[0-9]/.test(aPart);
    const bNumeric = /^[0-9]/.test(bPart);
    if (aNumeric !== bNumeric) return aNumeric ? -1 : 1;
    const aKey = aNumeric ? aPart.replace(/^0+/, '') : aPart;
    const bKey = bNumeric ? bPart.replace(/^0+/, '') : bPart;
    if (aNumeric && aKey.length !== bKey.length) return aKey.length - bKey.length;
    if (aKey !== bKey) return aKey < bKey ? -1 : 1;
  }
  return left.length - right.length;
};

/** 同一类别域的比较模式只需判断一次 */
const compareCategories = (a: string | number, b: string | number, numeric: boolean): number =>
  numeric ? (a === b ? 0 : a < b ? -1 : 1) : String(a).localeCompare(String(b));

const compareAscending: FieldOrderDefinition['compare'] = (a, b, context) =>
  compareCategories(
    a,
    b,
    context.values.every(value => typeof value === 'number'),
  );

/** ⚡域排序时准备内置升序比较；自定义定义保留原比较器与调用接收者 */
export const prepareCategoryComparator = (definition: FieldOrderDefinition, context: FieldOrderContext) => {
  if (definition.compare === compareAscending) {
    const numeric = context.values.every(value => typeof value === 'number');
    return (a: string | number, b: string | number) => compareCategories(a, b, numeric);
  }
  return (a: string | number, b: string | number) => definition.compare(a, b, context);
};

/** 内置分类排序规则列表，包含出现序、升降序与自然升降序共 5 种 */
export const BUILTIN_FIELD_ORDERS: ReadonlyArray<FieldOrderDefinition> = freezeDefinitions([
  defineFieldOrder({ name: BuiltinCategoryOrderMode.Appearance, compare: () => 0 }),
  defineFieldOrder({ name: BuiltinCategoryOrderMode.Ascending, compare: compareAscending }),
  defineFieldOrder({
    name: BuiltinCategoryOrderMode.Descending,
    compare: (a, b, context) =>
      -compareAscending(a, b, context) || context.values.indexOf(b) - context.values.indexOf(a),
  }),
  defineFieldOrder({ name: BuiltinCategoryOrderMode.NaturalAscending, compare: compareNatural }),
  defineFieldOrder({ name: BuiltinCategoryOrderMode.NaturalDescending, compare: (a, b) => -compareNatural(a, b) }),
]);

/**
 * 合并请求内的分类顺序定义，禁止重复和覆盖内置名称
 * @param definitions 自定义排序列表；省略时仅包含内置排序
 * @returns 当前请求的只读名称到定义映射
 * @throws {RetikzDataError} 名称为空白或与内置、自定义名称重复
 */
export const resolveFieldOrderRegistry = (
  definitions: ReadonlyArray<FieldOrderDefinition> = [],
): ReadonlyMap<string, FieldOrderDefinition> => {
  const registry = new Map(BUILTIN_FIELD_ORDERS.map(definition => [definition.name, definition]));
  for (const definition of definitions) {
    if (!definition.name.trim()) throw new RetikzDataError('data: field order name must be non-blank');
    if (registry.has(definition.name))
      throw new RetikzDataError(`data: duplicate field order registration "${definition.name}"`);
    registry.set(definition.name, definition);
  }
  return createReadonlyMap(registry);
};
