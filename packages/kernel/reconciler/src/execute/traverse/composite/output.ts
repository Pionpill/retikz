import type { CompileOccurrenceLocator, CompositeCompileScopeProps, CompositeOutputChild, IRScope } from '@retikz/core';
import { CompileExpansionKind, guardProviderOutput } from '@retikz/core';

import { createExecutionInvariantError, enterContext } from '../../runtime';
import type { CompositeRuntimeOutputChild } from '../../runtime';
import { isCompositeOutputHandle } from './handle';
import { commitCompositeReplay } from './replay';
import type {
  CompositeOutputContext,
  CompositeOutputTarget,
  PreparedCompositeOutputs,
  PreparedRuntimeOutput,
} from './types';

/** 匹配由普通图元及单层包装的重放组成的闭合分组；不递归将整个组件输出描述一遍 */
const describeOutputBlock = (
  output: Extract<CompositeRuntimeOutputChild, { kind: 'scope' }>,
  prepared: PreparedCompositeOutputs,
) => {
  const input: Array<unknown> = [output.props];
  const layouts: Array<object> = [];
  let primitives = 0;
  for (const child of output.children) {
    const entry = prepared.outputs.get(child)?.output;
    if (!entry) {
      if (!('type' in child) || 'namespace' in child || child.type === 'scope') return;
      input.push('ir', child);
      primitives++;
      continue;
    }
    let replay = entry;
    if (entry.kind === 'scope') {
      if (entry.children.length !== 1) return;
      const inner = prepared.outputs.get(entry.children[0])?.output;
      if (inner?.kind !== 'replay') return;
      input.push('scope', entry.props);
      replay = inner;
    }
    if (replay.kind !== 'replay') return;
    const transaction = prepared.replays.get(replay.replay)?.transaction;
    if (!transaction?.layoutIdentity) return;
    layouts.push(transaction.layoutIdentity);
    input.push('replay', replay.wrapper, transaction.originOccurrence);
  }
  return primitives ? { input, layouts } : undefined;
};

/** 将组件生成的 Scope 属性转换为普通作用域声明 */
const runtimeScopeChildOf = (props: CompositeCompileScopeProps): IRScope => {
  const { transforms, animations, ...rest } = props;
  return {
    type: 'scope',
    ...rest,
    ...(transforms === undefined ? {} : { transforms: [...transforms] }),
    ...(animations === undefined ? {} : { animations: [...animations] }),
    children: [],
  };
};

/** 批量编译组件输出子项时的偏移与输入上下文选项 */
type CompositeOutputChildrenOptions = {
  /** 本批子项在父输出序列中的起始下标 */
  offset?: number;
  /** 进入生成 Scope 子项时清除外层组件输入绑定 */
  clearCompositeInput?: boolean;
};

/** 按声明顺序分发组件输出子项：普通 IR 直接编译，句柄交给绑定子项、重放或生成作用域 */
export const compileCompositeOutputChildren = (
  context: CompositeOutputContext,
  outputs: ReadonlyArray<CompositeOutputChild>,
  target: CompositeOutputTarget,
  options: CompositeOutputChildrenOptions = {},
): void => {
  const { execution, compositeDepth, prepared } = context;
  const { frame, parentOccurrence, scopeSegment, semanticOwner } = target;
  const { offset = 0, clearCompositeInput = false } = options;
  const childFrame = clearCompositeInput
    ? { context: { ...frame.context, compositeInput: undefined }, state: frame.state }
    : frame;

  for (const [localIndex, child] of outputs.entries()) {
    const outputIndex = localIndex + offset;
    if (!isCompositeOutputHandle(execution.runtime, child)) {
      const childOccurrence: CompileOccurrenceLocator = {
        sourcePath: parentOccurrence.sourcePath,
        expansionPath: [...parentOccurrence.expansionPath, { kind: scopeSegment, index: outputIndex }],
      };
      execution.host.compilePreparedChild(child, childFrame, {
        index: outputIndex,
        occurrence: childOccurrence,
        compositeDepth,
        generated: true,
        semanticOwner:
          semanticOwner === undefined
            ? undefined
            : execution.runtime.state.execution.provenanceTracker?.createOwner(
                child,
                outputIndex,
                semanticOwner,
                true,
                execution.runtime.state.execution.namespaceStack.identity,
              ),
      });
      continue;
    }

    const preparedChild = prepared.outputs.get(child);
    if (preparedChild === undefined) {
      throw createExecutionInvariantError('internal: composite output child was not preflighted');
    }

    compileCompositeOutput(context, preparedChild, outputIndex, target);
  }
};

/** 编译组件句柄所表示的绑定子项、重放或作用域 */
export const compileCompositeOutput = (
  context: CompositeOutputContext,
  preparedChild: PreparedRuntimeOutput,
  index: number,
  target: CompositeOutputTarget,
): void => {
  const { execution, compositeDepth, owner, prepared } = context;
  const { output, scopeClipPath: preparedScopeClipPath } = preparedChild;
  const { frame, parentOccurrence, scopeSegment, semanticOwner } = target;

  if (output.kind === 'bound') {
    const boundOccurrence: CompileOccurrenceLocator = {
      sourcePath: parentOccurrence.sourcePath,
      expansionPath: [...parentOccurrence.expansionPath, { kind: scopeSegment, index }],
    };
    execution.host.compilePreparedChild(
      output.child,
      {
        context: {
          ...frame.context,
          subtreeContext: enterContext(frame.context.subtreeContext, output.runtimeInputs.provided),
          compositeInput: output.runtimeInputs,
        },
        state: frame.state,
      },
      {
        index,
        occurrence: boundOccurrence,
        compositeDepth,
        generated: true,
        semanticOwner:
          semanticOwner === undefined
            ? undefined
            : execution.runtime.state.execution.provenanceTracker?.createOwner(
                output.child,
                index,
                semanticOwner,
                true,
                execution.runtime.state.execution.namespaceStack.identity,
              ),
      },
    );

    return;
  }

  if (output.kind === 'replay') {
    commitCompositeReplay(context, output, index, target);
    return;
  }

  const runtimeScopeChild = guardProviderOutput(owner.label, () => runtimeScopeChildOf(output.props));
  const scopeSemanticOwner =
    semanticOwner === undefined
      ? undefined
      : execution.runtime.state.execution.provenanceTracker?.createOwner(
          runtimeScopeChild,
          index,
          semanticOwner,
          true,
          execution.runtime.state.execution.namespaceStack.identity,
        );
  const scopeOccurrence: CompileOccurrenceLocator = {
    sourcePath: parentOccurrence.sourcePath,
    expansionPath: [...parentOccurrence.expansionPath, { kind: scopeSegment, index }],
  };
  const retainedScope = execution.scopes?.get(output);
  execution.host.compileScopeChild(runtimeScopeChild, index, frame, {
    generatedOccurrence: scopeOccurrence,
    // 子项由 compileNested 提交，不能只比较 Scope 外壳；整块复用还需核对预检后的子项声明与布局身份
    blockStage:
      !retainedScope &&
      execution.host.compositeDispatcher?.block &&
      !execution.runtime.state.execution.provenanceTracker
        ? describeOutputBlock(output, prepared)
        : undefined,
    compositeDepth,
    semanticOwner: scopeSemanticOwner,
    compileNested: (scopeFrame, scopePreliminaryTransforms) => {
      if (retainedScope) return retainedScope(scopeFrame, scopeSemanticOwner, scopePreliminaryTransforms);
      compileCompositeOutputChildren(
        context,
        output.children,
        {
          frame: scopeFrame,
          parentOccurrence: scopeOccurrence,
          scopeSegment: CompileExpansionKind.ScopeChild,
          semanticOwner: scopeSemanticOwner,
          authoredPreliminaryTransforms: scopePreliminaryTransforms,
        },
        { clearCompositeInput: true },
      );
    },
    preResolvedClipPath: preparedScopeClipPath,
  });
};
