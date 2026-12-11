import { RetikzCoreError, RetikzCoreErrorCode, SceneSchema } from '@retikz/core';
import type { IRScene, Scene } from '@retikz/core';
import { SceneReconciler } from '@retikz/reconciler';

import { RetikzCliError, RetikzCliErrorCode } from './error.js';
import type { Diagnostic } from './error.js';
import { measureText, measurer } from './text-measure.js';
import type { TextMeasurerKind } from './text-measure.js';

/** 编译成功后直接供输出器消费，不持有活跃会话 */
export interface PreparedDiagram {
  /** 编译产出的渲染无关 Scene */
  scene: Scene;
  /** 编译阶段产生的结构化告警 */
  warnings: Array<Diagnostic>;
  /** 生效的主题模式 */
  theme: 'light' | 'dark';
  /** 当前使用的文本度量器标识 */
  measurer: TextMeasurerKind;
}

interface SchemaIssue {
  path: ReadonlyArray<PropertyKey>;
  code: string;
  message: string;
  errors?: ReadonlyArray<ReadonlyArray<SchemaIssue>>;
}

const DISCRIMINATOR_KEYS = new Set<PropertyKey>(['type', 'kind', 'namespace']);

const pointer = (path: ReadonlyArray<PropertyKey>): string =>
  path.map(key => '/' + String(key).replaceAll('~', '~0').replaceAll('/', '~1')).join('');

const isPath = (value: unknown): value is Array<string | number> =>
  Array.isArray(value) && value.every(key => typeof key === 'string' || (Number.isSafeInteger(key) && key >= 0));

const isRootTypeMismatch = (issue: SchemaIssue): boolean => issue.path.length === 0 && issue.code === 'invalid_type';

const isDiscriminatorMismatch = (issue: SchemaIssue): boolean =>
  issue.path.length === 1 &&
  DISCRIMINATOR_KEYS.has(issue.path[0]) &&
  (issue.code === 'invalid_value' || issue.code === 'invalid_type' || issue.code === 'invalid_literal');

const pathDepth = (item: Diagnostic): number => (item.path ? item.path.split('/').length : 0);

/** 按 union 分支排除根类型或判别字段不匹配的分支，保留命中分支的真实字段路径 */
const locateIssues = (issue: SchemaIssue, parent: ReadonlyArray<PropertyKey> = []): Array<Diagnostic> => {
  const path = [...parent, ...issue.path];
  const fallback: Diagnostic = {
    code: issue.code === 'invalid_type' ? 'IR_TYPE' : 'IR_SCHEMA',
    path: pointer(path),
    message: issue.message,
    hint: 'Check this value against retikz schema core scene.',
  };

  if (!issue.errors || issue.errors.length === 0) return [fallback];

  const matchingBranches = issue.errors.filter(
    branch => branch.length > 0 && !branch.some(child => isRootTypeMismatch(child) || isDiscriminatorMismatch(child)),
  );

  if (matchingBranches.length === 1) {
    return matchingBranches[0].flatMap(child => locateIssues(child, path));
  }

  const candidateBranches = matchingBranches.length > 1 ? matchingBranches : issue.errors;
  const candidates = candidateBranches.map(branch => {
    const diagnostics = branch.flatMap(child => locateIssues(child, path));
    const maxDepth = Math.max(0, ...diagnostics.map(pathDepth));
    return { diagnostics, maxDepth };
  });
  candidates.sort((left, right) => right.maxDepth - left.maxDepth);

  const fallbackDepth = pathDepth(fallback);
  if (
    candidates[0] &&
    candidates[0].maxDepth > fallbackDepth &&
    (!candidates[1] || candidates[0].maxDepth > candidates[1].maxDepth)
  ) {
    return candidates[0].diagnostics;
  }

  return [fallback];
};

const createInputError = (diagnostics: ReadonlyArray<Diagnostic>, cause?: unknown): RetikzCliError =>
  new RetikzCliError({
    code: RetikzCliErrorCode.Input,
    message: diagnostics.map(issue => issue.message).join('; '),
    details: { diagnostics, exitCode: 3 },
    cause,
  });

/** 在递归 schema 处理前限制 JSON 嵌套和规模；共享引用不视作新的类型 */
const checkSize = (input: unknown): void => {
  let count = 0;
  const visit = (value: unknown, depth: number): void => {
    if (++count > 500_000 || depth > 128) {
      throw createInputError([{ code: 'IR_LIMIT', message: 'IR exceeds 500000 values or 128 nesting levels.' }]);
    }
    if (value !== null && typeof value === 'object') {
      for (const child of Object.values(value)) visit(child, depth + 1);
    }
  };
  visit(input, 0);
};

const inputErrorCodes = new Set<RetikzCoreErrorCode>([
  RetikzCoreErrorCode.Compile,
  RetikzCoreErrorCode.Resolve,
  RetikzCoreErrorCode.Color,
  RetikzCoreErrorCode.Geometry,
  RetikzCoreErrorCode.Json,
  RetikzCoreErrorCode.Parse,
  RetikzCoreErrorCode.Provider,
  RetikzCoreErrorCode.Schema,
]);

/** 每份已校验 IR 独占一个编译会话；快照诊断为唯一告警来源 */
const compileIR = (ir: IRScene): PreparedDiagram => {
  const session = new SceneReconciler({ measureText, onWarn: () => {} });
  try {
    const { compilation } = session.mount(ir);
    return {
      scene: compilation.result.scene,
      warnings: compilation.diagnostics.map(({ code, message, path }) => ({
        code,
        message,
        path: pointer(path),
      })),
      theme: ir.theme?.mode ?? 'light',
      measurer,
    };
  } catch (error) {
    // 布局试算会包装节点字段错误；只解开已知的试算包装，不把任意内部异常归为输入错误
    const failure =
      error instanceof RetikzCoreError && error.code === RetikzCoreErrorCode.CompileLayoutProbeRecoverable
        ? error.cause
        : error;
    if (failure instanceof RetikzCoreError && inputErrorCodes.has(failure.code)) {
      const diagnostic: Diagnostic = { code: failure.code, message: failure.message };
      const path = failure.details.fieldPath;
      if (isPath(path)) {
        diagnostic.path = pointer(path);
      }
      throw createInputError([diagnostic], error);
    }
    throw error;
  } finally {
    session.dispose();
  }
};

/** 校验原始 kernel IR 并试编译一次；显式主题优先于 IR 的根主题 */
export const prepareDiagram = (input: unknown, theme?: 'light' | 'dark'): PreparedDiagram => {
  checkSize(input);
  const parsed = SceneSchema.safeParse(input);
  if (!parsed.success) {
    const diagnostics = parsed.error.issues.flatMap(issue => locateIssues(issue));
    throw createInputError(diagnostics, parsed.error);
  }
  const ir = parsed.data;
  return compileIR(theme ? { ...ir, theme: { ...ir.theme, mode: theme } } : ir);
};
