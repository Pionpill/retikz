import { bindPathTargets, compilePath, resolvePath } from '@retikz/core';
import type {
  PathResolution,
  PathTargetResolver,
  CompiledPath,
  PreparedPathCompilation,
  ScenePrimitive,
  CanonicalPathLabel,
  PreparedStrokeLabelLayout,
  PreparedStrokeLabelEmit,
} from '@retikz/core';
import { compareProperties, jsonStructuralEquals } from '@retikz/foundation';

import { canDrawLiteralPath, createPathCompileContext, createPathResolveContext } from '../../../compile';
import type { CompileRuntime, PendingPathEmission } from '../../../compile';
import {
  comparePaintResolutions,
  compareTextBlocks,
  createWeaveObservation,
  matchWeaveReferences,
  restoreWeaveResources,
  retainWeaveReads,
} from '../../shared';
import type { WeaveStages, WeavePathState, WeaveReferenceRead } from '../../shared';
import {
  comparePathResolutions,
  compareStrokeBindings,
  compareCanonicalPaths,
  comparePathStepGeometry,
  comparePathMarkContent,
  retainPathResolution,
} from './compare';

// 只用于已确认无变换与外部目标的声明，不捕获命名空间、工作区或宿主回调
const literalResolver: PathTargetResolver = { pointOfTarget: target => (Array.isArray(target) ? target : null) };

/** 后台预热与首次同步读取共享同一份表；合法空表也只构建一次 */
const withDeferredTargets = (
  canon: PathResolution,
  compiled: CompiledPath,
  enqueue: (prepare: () => void) => void,
): CompiledPath => {
  let targets: CompiledPath['targets'];
  const prepare = () => (targets ??= bindPathTargets(canon, { targetResolver: literalResolver }).targets);
  enqueue(prepare);
  return {
    ...compiled,
    get targets() {
      return prepare();
    },
  };
};

/** 不含引用、装饰或自定义定义的局部折线；整组复用可额外限定坐标精度 */
export const isLocalPolyline = (path: PathResolution, component?: (value: number) => boolean): boolean =>
  !!path.stroke &&
  !path.canon.arrow &&
  !path.canon.label?.length &&
  !path.canon.marks?.length &&
  !!path.canon.children?.every(
    step =>
      (step.kind === 'line' || step.kind === 'move') &&
      !('label' in step && step.label) &&
      Array.isArray(step.to) &&
      (!component || step.to.every(component)),
  );

/** 选择仍有效的标准描边原子产物；Definition 回调始终由 Core 执行 */
export const preparePathCompilation = (
  previous: { canon: PathResolution; compiled: CompiledPath },
  current: PathResolution,
  referencesValid = true,
): { prepared: PreparedPathCompilation; primitives: Array<ScenePrimitive> } => {
  const prepared: PreparedPathCompilation = {};
  const primitives: Array<ScenePrimitive> = [];
  const old = previous.canon;
  const cached = previous.compiled.stroke;
  if (old.definition !== current.definition || cached === undefined) return { prepared, primitives };
  const targetsEqual = referencesValid && comparePathStepGeometry(old.canon.children, current.canon.children);
  if (targetsEqual) prepared.targets = previous.compiled.targets;
  const geometryEqual = targetsEqual && old.canon.cornerRadius === current.canon.cornerRadius;
  const layout = cached.layout;
  const emit = current.stroke === undefined ? undefined : cached.emit;
  const nextLayout: NonNullable<NonNullable<PreparedPathCompilation['stroke']>['layout']> = {};
  const nextEmit: NonNullable<PreparedPathCompilation['stroke']>['emit'] = emit === undefined ? undefined : {};
  if (targetsEqual) nextLayout.originalMetrics = layout?.positions?.original;
  if (geometryEqual) {
    nextLayout.geometry = layout?.geometry;
    nextLayout.metrics = layout?.metrics;
    nextLayout.positions = layout?.positions;
  }
  const opacityEqual = old.canon.opacity === current.canon.opacity;
  const labelSlots = (
    kind: 'host' | 'steps',
    before: Array<CanonicalPathLabel | undefined>,
    after: Array<CanonicalPathLabel | undefined>,
  ) => {
    const layouts: Array<PreparedStrokeLabelLayout> = [];
    const emits: Array<PreparedStrokeLabelEmit> = [];
    for (const [index, label] of after.entries()) {
      const prior = before[index];
      const oldLayout = layout?.labels?.[kind]?.[index];
      const oldEmit = emit?.labels?.[kind]?.[index];
      const nextLabelLayout: PreparedStrokeLabelLayout = {};
      const nextLabelEmit: PreparedStrokeLabelEmit | undefined = nextEmit && {};
      if (prior !== undefined && label !== undefined) {
        const textEqual = compareTextBlocks(prior.text, label.text);
        if (textEqual) nextLabelLayout.measurement = oldLayout?.measurement;
        if (nextLabelEmit && textEqual && opacityEqual && prior.opacity === label.opacity)
          nextLabelEmit.content = oldEmit?.content;
        if (geometryEqual && jsonStructuralEquals(prior, label)) {
          nextLabelLayout.placement = oldLayout?.placement;
          if (nextLabelEmit && opacityEqual) nextLabelEmit.overall = oldEmit?.overall;
        }
      }
      if (nextLabelEmit?.overall != null) primitives.push(nextLabelEmit.overall);
      else if (nextLabelEmit?.content !== undefined) primitives.push(...nextLabelEmit.content);
      layouts.push(nextLabelLayout);
      if (nextLabelEmit) emits.push(nextLabelEmit);
    }
    return { layouts, emits };
  };
  const stepLabels = (path: PathResolution) =>
    (path.canon.children ?? []).map(step => ('label' in step ? step.label : undefined));
  const hosts = labelSlots('host', old.canon.label ?? [], current.canon.label ?? []);
  const steps = labelSlots('steps', stepLabels(old), stepLabels(current));
  nextLayout.labels = { host: hosts.layouts, steps: steps.layouts };
  if (nextEmit) nextEmit.labels = { host: hosts.emits, steps: steps.emits };
  const oldMarks = old.canon.marks ?? [];
  nextLayout.marks = [];
  if (nextEmit) nextEmit.marks = [];
  for (const [index, mark] of (current.canon.marks ?? []).entries()) {
    const prior = oldMarks.at(index);
    const priorBinding = prior === undefined ? undefined : old.stroke?.marks.get(prior);
    const binding = current.stroke?.marks.get(mark);
    const contentEqual =
      priorBinding !== undefined && binding !== undefined && comparePathMarkContent(priorBinding, binding);
    const content = contentEqual ? emit?.marks?.[index]?.content : undefined;
    if (content !== undefined) primitives.push(...content);
    // 放置只依赖当前位置与几何，局部内容不保存位置历史
    nextLayout.marks.push(
      geometryEqual &&
        prior !== undefined &&
        jsonStructuralEquals(prior, mark) &&
        old.canon.strokeWidth === current.canon.strokeWidth &&
        compareProperties(priorBinding?.geometry, binding?.geometry, { depth: 2 })
        ? (layout?.marks?.[index] ?? {})
        : {},
    );
    nextEmit?.marks?.push({ content });
  }
  // 填色和描边色只影响绘制；保留箭头绑定与打断标签等主体布局依赖
  const bodyLayoutEqual =
    geometryEqual &&
    compareCanonicalPaths(old.canon, current.canon, false, false) &&
    compareStrokeBindings(old.stroke, current.stroke, false);
  if (bodyLayoutEqual) nextLayout.body = layout?.body;
  if (
    nextEmit &&
    bodyLayoutEqual &&
    comparePaintResolutions(old.canon.stroke, current.canon.stroke) &&
    comparePaintResolutions(old.canon.fill, current.canon.fill)
  ) {
    nextEmit.body = emit?.body;
    nextEmit.arrows = emit?.arrows;
    if (nextEmit.body !== undefined) primitives.push(nextEmit.body);
  }
  prepared.stroke = { layout: nextLayout, emit: nextEmit };
  return { prepared, primitives };
};

/** 按输入、编译上下文与引用依赖复用路径产物，变化时保留有效的 prepared 槽位 */
export const executeWeavePath = (
  runtime: CompileRuntime,
  pending: PendingPathEmission,
  previous?: WeaveStages<WeavePathState>,
): {
  resolve: NonNullable<WeavePathState['resolve']>;
  compile: NonNullable<WeavePathState['compile']>;
  referenceReads: ReadonlyArray<WeaveReferenceRead>;
  reused: boolean;
} => {
  // 排队只在过滤动画时改写 path；解析不依赖 Node 默认值或主题外壳
  const resolveInputs = { path: pending.path, pathDefaults: pending.scopeDefaults.path, mode: pending.theme.mode };
  const compileInputs = { scopeChain: pending.scopeChain };
  const previousCompile = previous?.compile;
  const previousReads = previous?.referenceReads ?? [];
  const priorResolve = previous?.resolve;
  const before = priorResolve?.value;
  let observation: ReturnType<typeof createWeaveObservation> | undefined;
  let canon = before;

  // 1. 未命中解析阶段时才创建资源与诊断收集器
  if (
    priorResolve?.value == null ||
    previousCompile?.diagnostics.length !== 0 ||
    priorResolve.context.mode !== resolveInputs.mode ||
    !jsonStructuralEquals(priorResolve.context.pathDefaults, resolveInputs.pathDefaults) ||
    !jsonStructuralEquals(priorResolve.input, resolveInputs.path)
  ) {
    observation = createWeaveObservation(runtime, 'output');
    canon = retainPathResolution(
      before,
      resolvePath(pending.path, createPathResolveContext(observation.runtime, pending)),
    );
  } else {
    canon = priorResolve.value;
  }

  // 2. 核对引用、编译上下文与解析结果，并要求新旧诊断均允许整体复用
  const referencesValid =
    previousCompile !== undefined && matchWeaveReferences(previousReads, runtime.state.execution.namespaceStack);
  const canRetain =
    previousCompile?.diagnostics.length === 0 &&
    jsonStructuralEquals(previousCompile.context.scopeChain, compileInputs.scopeChain);
  // 刷新世界参考点；只有本轮反投影后的局部点仍相等，才复用已有描边
  let placed: CompiledPath | undefined;
  if (
    !canRetain &&
    before === canon &&
    previousCompile?.diagnostics.length === 0 &&
    !previousReads.length &&
    previousCompile.value.targets &&
    isLocalPolyline(canon)
  ) {
    const { targetResolver } = createPathCompileContext(runtime, pending);
    const targets = new Map(previousCompile.value.targets);
    let same = true;
    for (const [key, prior] of targets) {
      const bound = targetResolver.bindTarget?.(prior.target, pending.scopeChain);
      if (!bound || !jsonStructuralEquals(bound.point, prior.point)) {
        same = false;
        break;
      }
      targets.set(key, bound);
    }
    if (same) placed = { ...previousCompile.value, targets };
  }
  if (
    before != null &&
    previousCompile?.value != null &&
    (canRetain || placed !== undefined) &&
    referencesValid &&
    !observation?.diagnostics.length &&
    comparePathResolutions(before, canon)
  ) {
    restoreWeaveResources(runtime, previousCompile.resources);
    return {
      resolve: {
        input: pending.path,
        context: { pathDefaults: resolveInputs.pathDefaults, mode: resolveInputs.mode },
        value: canon,
      },
      compile: { ...previousCompile, context: compileInputs, value: placed ?? previousCompile.value },
      referenceReads: previousReads,
      reused: true,
    };
  }

  observation ??= createWeaveObservation(runtime, 'output');
  // 3. 整体不能复用时，选择有效 prepared 槽位并恢复其使用的绘制资源
  const selected =
    before != null && previousCompile?.value != null && canRetain
      ? preparePathCompilation({ canon: before, compiled: previousCompile.value }, canon, referencesValid)
      : undefined;
  if (selected !== undefined)
    restoreWeaveResources(observation.runtime, previousCompile!.resources, selected.primitives);
  const enqueue = runtime.context.deferPathTargets;
  const deferred = !previousCompile && enqueue && canDrawLiteralPath(canon, pending.scopeChain);
  const compiled = runtime.state.execution.namespaceStack.observeReferences(observation.read, () =>
    compilePath(
      canon,
      createPathCompileContext(observation.runtime, pending),
      deferred ? { targets: new Map() } : selected?.prepared,
    ),
  );
  // 局部复用可能跳过原有读取，保留仍有效的依赖事实
  if (referencesValid && selected !== undefined) retainWeaveReads(observation.reads, previousReads);
  return {
    resolve: {
      input: pending.path,
      context: { pathDefaults: resolveInputs.pathDefaults, mode: resolveInputs.mode },
      value: canon,
    },
    compile: {
      ...observation.facts(),
      context: compileInputs,
      value: deferred ? withDeferredTargets(canon, compiled, enqueue) : compiled,
    },
    referenceReads: observation.reads,
    reused: false,
  };
};
