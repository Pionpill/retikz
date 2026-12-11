import type { JsonValue } from '@retikz/foundation';
import { expect, it } from 'vitest';
import type { ZodType } from 'zod';

import { isJsonObject } from '../../../../scripts/evals';
import type { createLayoutSuite } from './create-suite';
import { suite as flex } from './flex/suite';
import { suite as grid } from './grid/suite';
import { suite as overlay } from './overlay/suite';

/** 同一轨道定义在显式行列、隐式行列中复用；单独保留上下界的语义位置。 */
function policyPath(path: string) {
  return path.replace(/^\$\.(columns\[\*\]|rows\[\*\]|implicitColumn|implicitRow)\./, '$.track.');
}

function enumLocations(contract: JsonValue) {
  const locations = new Map<string, Set<string>>();
  const visit = (node: JsonValue, path: string) => {
    if (!isJsonObject(node) || path.endsWith('.child')) return;
    if (typeof node.$ref === 'string') {
      if (!node.$ref.startsWith('#/$defs/') || !isJsonObject(contract) || !isJsonObject(contract.$defs))
        throw Error('无法解析 Layout 契约引用：' + node.$ref);
      visit(contract.$defs[node.$ref.slice('#/$defs/'.length)], path);
    }
    if (Array.isArray(node.enum)) {
      const values = locations.get(path) ?? new Set<string>();
      for (const value of node.enum) {
        if (typeof value !== 'string') throw Error('需要为新的非字符串枚举补充判分：' + path);
        values.add(value);
      }
      locations.set(path, values);
    }
    if (isJsonObject(node.properties))
      for (const [field, child] of Object.entries(node.properties)) visit(child, path + '.' + field);
    if (node.items) visit(node.items, path + '[*]');
    for (const keyword of ['anyOf', 'oneOf', 'allOf'])
      if (Array.isArray(node[keyword])) for (const branch of node[keyword]) visit(branch, path);
  };
  visit(contract, '$');
  return locations;
}

/** 参考值须通过判分，且只替换该叶子的另一个合法枚举值必须在同一路径被判错。 */
function checkPolicies<S extends ZodType>(name: string, suite: ReturnType<typeof createLayoutSuite<S>>) {
  it(name + ' 的每个枚举取值都有可辨别的作者场景', () => {
    const locations = enumLocations(JSON.parse(JSON.stringify(suite.contract)));
    const missing = new Set(
      [...locations].flatMap(([path, values]) => [...values].map(value => policyPath(path) + ':' + value)),
    );
    expect(missing.size).toBeGreaterThan(0);
    for (const item of suite.cases) {
      const answer: JsonValue = JSON.parse(JSON.stringify(item.expected));
      const correct = suite.grade(item, JSON.stringify(answer));
      expect(correct.success, item.id).toBe(true);
      function visit(node: JsonValue, path: string) {
        if (Array.isArray(node)) {
          node.forEach((child, index) => visit(child, path + '[' + index + ']'));
          return;
        }
        if (!isJsonObject(node)) return;
        for (const [field, value] of Object.entries(node)) {
          if (field === 'child') continue;
          const leaf = path + '.' + field;
          const location = leaf.replace(/\[\d+\]/g, '[*]');
          const options = locations.get(location);
          if (typeof value !== 'string' || !options) {
            visit(value, leaf);
            continue;
          }
          const key = policyPath(location) + ':' + value;
          if (!missing.has(key)) continue;
          expect(
            correct.checks.some(c => c.kind === 'value' && c.path === leaf && c.passed),
            item.id + leaf,
          ).toBe(true);
          for (const other of options) {
            if (other === value) continue;
            node[field] = other;
            const wrong = suite.grade(item, JSON.stringify(answer));
            node[field] = value;
            if (
              wrong.schemaValid &&
              !wrong.success &&
              wrong.checks.some(c => c.kind === 'value' && c.path === leaf && !c.passed)
            ) {
              missing.delete(key);
              break;
            }
          }
        }
      }
      visit(answer, '$');
    }
    expect([...missing].sort()).toEqual([]);
  });
}
checkPolicies('Flex', flex);
checkPolicies('Grid', grid);
checkPolicies('Overlay', overlay);
