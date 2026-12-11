import type { JsonValue } from '@retikz/foundation';

import { isJsonObject } from '../../../../scripts/evals';

export type OptionalLayoutDefault = 'empty-children' | 'zero-offset-y' | 'aligned-first-item';

/** 仅在题目允许时折叠显式默认值。子图元不递归展开，给定的嵌套输入必须保真。 */
export function projectLayoutAnswer(
  value: JsonValue,
  reference: JsonValue,
  defaults: ReadonlyArray<OptionalLayoutDefault> = [],
): JsonValue {
  if (!isJsonObject(value) || !isJsonObject(reference)) return value;
  if (defaults.includes('empty-children') && Array.isArray(value.children) && value.children.length === 0) {
    const result = { ...value };
    delete result.children;
    return result;
  }
  const expectedItems = reference.children;
  if (!Array.isArray(value.children) || !Array.isArray(expectedItems)) return value;
  const children = value.children.map((item, index) => {
    const expected = expectedItems[index];
    if (!isJsonObject(item) || !isJsonObject(expected)) return item;
    const result = { ...item };
    const child = item.child,
      ref = expected.child;
    if (
      isJsonObject(child) &&
      child.type === 'node' &&
      !Object.hasOwn(child, 'position') &&
      isJsonObject(ref) &&
      ref.type === 'node' &&
      Array.isArray(ref.position) &&
      ref.position.length === 2 &&
      ref.position.every(n => n === 0)
    ) {
      result.child = { ...child, position: [0, 0] };
    }
    if (defaults.includes('zero-offset-y') && isJsonObject(item.offset) && item.offset.y === 0) {
      const offset = { ...item.offset };
      delete offset.y;
      result.offset = offset;
    }
    if (
      defaults.includes('aligned-first-item') &&
      index === 0 &&
      isJsonObject(item.placement) &&
      item.placement.kind === 'aligned' &&
      Object.keys(item.placement).length === 1
    )
      delete result.placement;
    return result;
  });
  return { ...value, children };
}
