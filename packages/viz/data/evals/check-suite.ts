import { expect, it } from 'vitest';
import type { ZodType } from 'zod';

import { inspectSchemaEvalCoverage, writeSchemaCoverageReport } from '../../../../scripts/evals';
import type { createDataEvalSuite } from './create-suite';

/** 校验题库、合法错答与模型输入隔离，并生成离线覆盖证据 */
export const checkDataSuite = <TSchema extends ZodType>(
  name: string,
  suite: ReturnType<typeof createDataEvalSuite<TSchema>>,
  prohibitedField?: { reason: string; description: string; path: string },
) => {
  it('题号唯一', () => expect(new Set(suite.cases.map(item => item.id)).size).toBe(suite.cases.length));
  for (const [index, item] of suite.cases.entries())
    it(item.id, () => {
      const correct = suite.grade(item, JSON.stringify(item.expected));
      expect(correct.success, correct.diagnostics.join('\n')).toBe(true);
      const other = item.contrastId
        ? suite.cases.find(candidate => candidate.id === item.contrastId)
        : suite.cases[(index + 1) % suite.cases.length];
      if (!other) throw new Error('未找到对照题：' + item.contrastId);
      if (item.contrastId) expect(other.contrastId).toBe(item.id);
      const wrong = suite.grade(item, JSON.stringify(other.expected));
      expect(wrong.schemaValid).toBe(true);
      expect(wrong.success).toBe(false);
      expect(JSON.parse(suite.prompt(item)!.user)).toEqual({ schema: suite.contract, task: item.task });
    });
  it('本契约负责的输入位置都有判分证据', () => {
    const report = inspectSchemaEvalCoverage(suite.contract, suite.cases, suite.grade);
    writeSchemaCoverageReport(report, {
      directory: new URL('../../../../notes/reports/', import.meta.url),
      name: 'data-' + name + '-eval-offline',
      title: name + ' 离线断言覆盖',
      description:
        '仅统计本契约直接断言，不代表模型准确率。开放参数检查题设指定的 JSON，不推断注册定义私有行为。' +
        (prohibitedField?.reason ?? ''),
    });
    // 只豁免禁用分支的精确 JSON Pointer，不豁免其他分支上的同名可选字段
    const prohibitedPointer =
      prohibitedField &&
      report.entries.find(
        entry =>
          entry.kind === 'description' &&
          entry.path === prohibitedField.path &&
          entry.description === prohibitedField.description,
      )?.pointer;
    if (prohibitedField) expect(prohibitedPointer).toBeDefined();
    const unexpected = report.entries.filter(entry => entry.status === 'gap' && entry.pointer !== prohibitedPointer);
    expect(unexpected.map(entry => [entry.pointer, entry.path])).toEqual([]);
  });
};
