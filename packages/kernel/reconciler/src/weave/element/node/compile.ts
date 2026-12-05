import { compileNode, evaluatePosition, evaluatePositionTargetWorld, NodeTextColor, resolveNode } from '@retikz/core';
import type { CanonicalNode, NodeCompileContext, CompiledNode, IRNode, ScenePrimitive } from '@retikz/core';
import { compareProperties, jsonStructuralEquals } from '@retikz/foundation';
import type { PropertyPath } from '@retikz/foundation';

import type { CompileRuntime, SubtreeCompileContext } from '../../../compile';
import { createNodeCompileContext, createNodeResolveContext } from '../../../compile';
import {
  compareTextBlocks,
  createWeaveObservation,
  matchWeaveReferences,
  restoreWeaveResources,
  retainWeaveReads,
} from '../../shared';
import type { WeaveStages, WeaveNodeState, WeaveReferenceRead } from '../../shared';
import {
  compareCanonicalNodes,
  compareNodeLayoutInputs,
  compareNodeMeasurementInputs,
  retainCanonicalNode,
} from './compare';

/** 编译变化的 Node，并保留仍有效的局部布局 */
export const compileWeaveNode = (
  canon: CanonicalNode,
  context: NodeCompileContext,
  previous?: { canon: CanonicalNode; compiled: CompiledNode },
  referencesValid = true,
  restoreDrawing?: (primitives: Array<ScenePrimitive>) => void,
) => {
  if (previous === undefined) return compileNode(canon, context);
  if (!referencesValid || !compareNodeLayoutInputs(previous.canon, canon)) {
    const measured = compareNodeMeasurementInputs(previous.canon, canon);
    return compileNode(canon, context, {
      layout: {
        ...(measured ? { content: previous.compiled.layout.content, frame: previous.compiled.layout.frame } : {}),
        labels: canon.labels.map((label, index) => ({
          measurement: compareTextBlocks(previous.canon.labels[index]?.text, label.text)
            ? previous.compiled.layout.labels?.[index]?.measurement
            : undefined,
        })),
      },
    });
  }
  const position = canon.layout.position;
  if (!Array.isArray(position) && 'kind' in position)
    evaluatePositionTargetWorld(position.target, context.positionContext);
  else evaluatePosition(position, context.positionContext);
  const old = previous.compiled;
  const sameLabels = previous.canon.labels === canon.labels;
  // 锚点放置可读取标签布局；标签变化时不沿用依赖旧标签的最终位置
  const stablePlacement = sameLabels || Array.isArray(position);
  const sameLabel = canon.labels.map(
    (label, index) => sameLabels || jsonStructuralEquals(previous.canon.labels[index], label),
  );
  const layout = sameLabels
    ? old.layout
    : {
        content: old.layout.content,
        frame: old.layout.frame,
        placement: stablePlacement ? old.layout.placement : undefined,
        labels: canon.labels.map((label, index) =>
          sameLabel[index]
            ? (old.layout.labels?.[index] ?? {})
            : {
                measurement: compareTextBlocks(previous.canon.labels[index]?.text, label.text)
                  ? old.layout.labels?.[index]?.measurement
                  : undefined,
              },
        ),
      };
  const sameOpacity = previous.canon.style.opacity === canon.style.opacity;
  const emit = stablePlacement
    ? {
        frame: previous.canon.style === canon.style ? old.emit.frame : undefined,
        content: sameOpacity && previous.canon.text === canon.text ? old.emit.content : undefined,
        labels: sameLabel.map((same, index) => (same && sameOpacity ? (old.emit.labels?.[index] ?? {}) : {})),
      }
    : undefined;
  if (restoreDrawing && emit)
    restoreDrawing([
      ...(emit.frame ?? []),
      ...(emit.content ?? []),
      ...emit.labels.flatMap(label => label.overall ?? []),
    ]);
  return compileNode(canon, context, { layout, emit });
};

/** 按输入、编译上下文与引用依赖复用节点产物，变化时保留有效的局部布局 */
export const executeWeaveNode = (
  runtime: CompileRuntime,
  child: IRNode,
  path: PropertyPath,
  context: SubtreeCompileContext,
  previous?: WeaveStages<WeaveNodeState>,
): {
  resolve: NonNullable<WeaveNodeState['resolve']>;
  compile: NonNullable<WeaveNodeState['compile']>;
  referenceReads: ReadonlyArray<WeaveReferenceRead>;
  reused: boolean;
} => {
  // child 来自不可变编辑输入；默认配置只取 Node 通道，registry 与根配置由会话保证稳定
  const resolveInputs = {
    child,
    nodeDefaults: context.inheritance.defaults.node,
    mode: context.inheritance.theme.mode,
  };
  const compileInputs = { scopeChain: context.transformChains, proposal: context.layout?.childProposal };
  const previousCompile = previous?.compile;
  const previousReads = previous?.referenceReads ?? [];
  const priorResolve = previous?.resolve;
  const before = priorResolve?.value;
  let observation: ReturnType<typeof createWeaveObservation> | undefined;
  let canon = before;

  const sameResolveContext =
    priorResolve?.value != null &&
    previousCompile?.diagnostics.length === 0 &&
    priorResolve.context.mode === resolveInputs.mode &&
    jsonStructuralEquals(priorResolve.context.nodeDefaults, resolveInputs.nodeDefaults);
  // 1. 未命中解析阶段时才创建资源与诊断收集器
  if (!sameResolveContext || !jsonStructuralEquals(priorResolve.input, resolveInputs.child)) {
    observation = createWeaveObservation(runtime);
    const resolveContext = createNodeResolveContext(observation.runtime, path, context);
    const defaults = resolveInputs.nodeDefaults?.style;
    // 仅填充变化且标签不依赖填充对比色时，解析本轮主体并沿用已确定化的标签
    const keepLabels =
      sameResolveContext &&
      before &&
      before.labels.length > 0 &&
      child.label === priorResolve.input.label &&
      child.style?.fill !== priorResolve.input.style?.fill &&
      (child.style?.textColor ?? defaults?.textColor ?? child.style?.color ?? defaults?.color) !==
        NodeTextColor.Contrast &&
      compareProperties({ ...child, style: priorResolve.input.style }, priorResolve.input) &&
      compareProperties({ ...child.style, fill: undefined }, { ...priorResolve.input.style, fill: undefined });
    const resolved = resolveNode(keepLabels ? { ...child, label: undefined } : child, resolveContext);
    canon = retainCanonicalNode(before, keepLabels ? { ...resolved, labels: before.labels } : resolved);
  } else {
    canon = priorResolve.value;
  }

  // 2. 核对引用、编译上下文与解析结果，并要求新旧诊断均允许整体复用
  const referencesValid =
    previousCompile !== undefined && matchWeaveReferences(previousReads, runtime.state.execution.namespaceStack);
  const sameProposal =
    previousCompile !== undefined && jsonStructuralEquals(previousCompile.context.proposal, compileInputs.proposal);
  const canRetain =
    previousCompile !== undefined &&
    previousCompile.diagnostics.length === 0 &&
    (jsonStructuralEquals(previousCompile.context.scopeChain, compileInputs.scopeChain) ||
      (Array.isArray(before?.layout.position) && Array.isArray(canon.layout.position) && !previousReads.length)) &&
    sameProposal;
  if (
    before !== undefined &&
    previousCompile !== undefined &&
    canRetain &&
    referencesValid &&
    !observation?.diagnostics.length &&
    compareCanonicalNodes(before, canon)
  ) {
    restoreWeaveResources(runtime, previousCompile.resources);
    return {
      resolve: {
        input: child,
        context: { nodeDefaults: resolveInputs.nodeDefaults, mode: resolveInputs.mode },
        value: canon,
      },
      compile: { ...previousCompile, context: compileInputs },
      referenceReads: previousReads,
      reused: true,
    };
  }

  observation ??= createWeaveObservation(runtime);
  // 3. 整体不能复用时，选择仍有效的测量或布局产物参与重新编译
  const reusable =
    before !== undefined && previousCompile !== undefined && previousCompile.diagnostics.length === 0 && sameProposal
      ? { canon: before, compiled: previousCompile.value }
      : undefined;
  const compiled = runtime.state.execution.namespaceStack.observeReferences(observation.read, () =>
    compileWeaveNode(
      canon,
      createNodeCompileContext(observation.runtime, canon, path, context),
      reusable,
      referencesValid && canRetain,
      previousCompile && (previousCompile.resources.paints.length || previousCompile.resources.clips.length)
        ? primitives => restoreWeaveResources(observation.runtime, previousCompile.resources, primitives)
        : undefined,
    ),
  );
  // 局部复用可能跳过原有读取，保留仍有效的依赖事实
  if (canRetain && referencesValid && reusable !== undefined) retainWeaveReads(observation.reads, previousReads);
  return {
    resolve: {
      input: child,
      context: { nodeDefaults: resolveInputs.nodeDefaults, mode: resolveInputs.mode },
      value: canon,
    },
    compile: { ...observation.facts(), context: compileInputs, value: compiled },
    referenceReads: observation.reads,
    reused: false,
  };
};
