import { calculateScopeEnvelopeBounds } from '@retikz/core';
import type { CompiledReferenceGeometry } from '@retikz/core';
import { compareProperties, jsonStructuralEquals } from '@retikz/foundation';
import type { AxisAlignedBounds } from '@retikz/math';

import { shouldEmitScopeGroup } from '../../execute';
import { compareReferenceGeometry } from '../shared';
import type { WeaveDependencyKind, WeaveEntry, WeaveScopeEntry } from '../shared';
import { outputTaskAddress, prepareTaskAddress } from './task';
import type { WeaveTaskAddress } from './task';
import type { WeaveExecutionRuntime } from './types';

/** 严格位于旧矩形内部的贡献不会提供或替换任一边界，包括数值平局 */
const isInteriorContribution = (
  layouts: ReadonlyArray<CompiledReferenceGeometry>,
  bounds: AxisAlignedBounds,
): boolean => {
  const child = calculateScopeEnvelopeBounds(layouts);
  return (
    child !== undefined &&
    child.minX > bounds.minX &&
    child.maxX < bounds.maxX &&
    child.minY > bounds.minY &&
    child.maxY < bounds.maxY
  );
};

const publishedOutput = (run: WeaveExecutionRuntime, entry: WeaveEntry) => {
  const execution = run.executions.get(entry)!;
  return execution.sharedOutput?.output ?? execution.frame.state;
};

const mayChange = (run: WeaveExecutionRuntime, entry: WeaveEntry, seen = new Set<WeaveEntry>()): boolean => {
  const {
    context: { transaction },
    selection: { pending },
    executions,
    layoutParent,
  } = run;
  if (pending.has(entry) || executions.has(entry)) return true;
  if (entry === layoutParent) return true;
  if (seen.has(entry)) return false;
  seen.add(entry);
  const state = transaction.readState(entry);
  for (const producer of state.dependencies.keys()) if (mayChange(run, producer, seen)) return true;
  for (const ancestor of ancestorsOf(run, entry)) {
    if (pending.has(ancestor) || executions.has(ancestor)) return true;
    for (const [producer, kinds] of transaction.readState(ancestor).dependencies)
      if (kinds.some(kind => kind !== 'layout') && mayChange(run, producer, seen)) return true;
  }
  return false;
};

const descendants = function* (run: WeaveExecutionRuntime, scope: WeaveScopeEntry): Generator<WeaveEntry> {
  for (const child of run.context.transaction.readState(scope).children) {
    yield child;
    if (child.type === 'scope') yield* descendants(run, child);
  }
};

/** 收集条目由近到远的祖先 Scope 列表 */
export const ancestorsOf = (run: WeaveExecutionRuntime, entry: WeaveEntry): Array<WeaveScopeEntry> => {
  const { transaction } = run.context;
  const ancestors: Array<WeaveScopeEntry> = [];
  let parent = transaction.readState(entry).parent;
  while (parent.type !== 'root') {
    ancestors.push(parent);
    parent = transaction.readState(parent).parent;
  }
  return ancestors;
};

/** 将条目及其祖先缓存失效并登记准备与输出任务 */
export const notifyWeaveEntry = (run: WeaveExecutionRuntime, entry: WeaveEntry): void => {
  const {
    selection: { pending },
    executions,
    assembled,
    queue,
  } = run;
  assembled.delete(entry);
  for (const ancestor of ancestorsOf(run, entry)) assembled.delete(ancestor);
  if (!pending.has(entry) && !executions.has(entry))
    pending.set(entry, {
      check: entry.type === 'scope' ? undefined : entry.current?.contribution,
      inputs: [],
      consume: () => {},
    });
  queue.request(prepareTaskAddress(entry));
  queue.request(outputTaskAddress(entry));
};

/** 推进条目的父级及非布局上游依赖到就绪态 */
export const ensureWeaveDependencies = (run: WeaveExecutionRuntime, entry: WeaveEntry): void => {
  const {
    context: { transaction },
    checking,
    checked,
  } = run;
  if (checking.has(entry) || checked.has(entry)) return;
  checking.add(entry);
  const parent = transaction.readState(entry).parent;
  if (parent.type !== 'root' && !checking.has(parent)) ensureWeaveEntry(run, parent);
  for (const [producer, kinds] of transaction.readState(entry).dependencies) {
    if (kinds.every(kind => kind === 'layout') || checking.has(producer)) continue;
    ensureWeaveEntry(run, producer);
  }
  checking.delete(entry);
  checked.add(entry);
};

/** 在读取点确保可能变化的条目完成准备阶段 */
export const ensureWeaveEntry = (run: WeaveExecutionRuntime, entry: WeaveEntry): void => {
  if (!mayChange(run, entry)) return;
  ensureWeaveDependencies(run, entry);
  if (run.selection.pending.has(entry)) run.queue.require(prepareTaskAddress(entry));
};

/** 在读取点确保 Scope 的子布局与世界投影均已就绪 */
export const requireWeaveProjection = (run: WeaveExecutionRuntime, entry: WeaveScopeEntry): void => {
  const {
    context: { transaction },
    executions,
    queue,
  } = run;
  ensureWeaveEntry(run, entry);
  if (!executions.has(entry) && mayChange(run, entry)) {
    for (const child of transaction.readState(entry).children) {
      if (child.type === 'scope') requireWeaveProjection(run, child);
      else if (child.type !== 'path') ensureWeaveEntry(run, child);
    }
    ensureWeaveEntry(run, entry);
  }
  if (executions.has(entry)) queue.require({ entry, phase: 'project' });
};

/** 阶段完成后按实际输出通道比较结果，并通知受影响的直接消费者 */
export const notifyWeaveConsumers = (run: WeaveExecutionRuntime, task: WeaveTaskAddress): void => {
  const {
    context: { root, transaction },
    executions,
    assembled,
    changedOutputs,
  } = run;

  if (task.phase === 'output') {
    const entry = task.entry;
    const previousCount = (element: WeaveEntry): number => {
      if (element.type !== 'scope') return element.current?.contribution?.output.primitives.length ?? 0;
      const state = element.current;
      if (state?.compile === undefined) return 0;
      // ⚡自身属性已要求输出分组时，不必向后代查找第一个可绘制子项
      if (
        shouldEmitScopeGroup(
          0,
          state.compile.value.layout.overall.transforms,
          state.compile.value.emit.overall.id,
          state.compile.value.emit.overall.clipRef !== undefined,
        )
      )
        return 1;
      return state.children.some(child => previousCount(child) > 0) ? 1 : 0;
    };
    if (previousCount(entry) !== publishedOutput(run, entry).primitives.length)
      for (const parent of ancestorsOf(run, entry)) {
        changedOutputs.add(parent);
        assembled.delete(parent);
      }
    return;
  }

  const producer = task.entry;
  const state = transaction.readState(producer);
  const previousContribution = producer.type === 'scope' ? undefined : producer.current?.contribution;
  const previousBindings = previousContribution?.bindings ?? [];
  const bindings = executions.get(producer)?.bindings ?? [];
  if (producer.type === 'composite') {
    const before = new Set(previousBindings.map(binding => binding.id));
    const after = new Set(bindings.map(binding => binding.id));
    for (const name of new Set([...before, ...after])) {
      if (before.has(name) === after.has(name)) continue;
      for (const reader of transaction.readState(root).readers.get(name) ?? []) {
        if (reader !== producer && reader.current !== null) notifyWeaveEntry(run, reader);
      }
    }
  }

  // 先比较生产者实际输出通道；只通知直接消费者，由其按查询及 prepared 槽位继续核对
  // ⚡同一生产者的本次通知只比较一次连续相同的通道，不跨生产者、阶段或事务复用
  let previousKind: WeaveDependencyKind | undefined;
  let previousChanged = false;
  const channelChanged = (kind: WeaveDependencyKind): boolean => {
    if (
      kind === previousKind ||
      (typeof kind === 'object' &&
        typeof previousKind === 'object' &&
        kind.anchor === previousKind.anchor &&
        kind.boundary === previousKind.boundary)
    )
      return previousChanged;
    previousKind = kind;
    previousChanged =
      kind === 'layout'
        ? !jsonStructuralEquals(previousContribution?.output.geometries, publishedOutput(run, producer).geometries)
        : previousBindings.length !== bindings.length ||
          bindings.some((binding, index) => {
            const previous = previousBindings[index];
            return (
              previous.id !== binding.id ||
              !jsonStructuralEquals(previous.entry.irPath, binding.entry.irPath) ||
              !compareReferenceGeometry(previous.entry.geometry, binding.entry.geometry, kind)
            );
          });
    return previousChanged;
  };

  if (producer.type === 'scope') {
    if (
      state.consumers.size > 0 &&
      task.phase === 'project' &&
      (transaction.readState(producer).origin.own.id === undefined ||
        !jsonStructuralEquals(
          producer.current?.compile?.value.layout.overall,
          executions.get(producer)!.scope!.compiled.layout.overall,
        ))
    )
      for (const consumer of state.consumers) notifyWeaveEntry(run, consumer);
  } else {
    for (const consumer of state.consumers) {
      const kinds = transaction.readState(consumer).dependencies.get(producer);
      if (!kinds?.some(channelChanged)) continue;
      // ⚡具名 Scope 只向父级投影自己的包络。旧、新子贡献均在内部时，
      // 不调度父级布局；其它读取、匿名投影与绘制输出仍走原有通道
      if (
        consumer.type === 'scope' &&
        consumer === state.parent &&
        kinds.length === 1 &&
        kinds[0] === 'layout' &&
        consumer.current?.origin.own.id !== undefined
      ) {
        const bounds = consumer.current.compile?.envelopeBounds;
        const previous = previousContribution?.output.geometries;
        if (
          bounds !== undefined &&
          previous !== undefined &&
          isInteriorContribution(previous, bounds) &&
          isInteriorContribution(publishedOutput(run, producer).geometries, bounds)
        ) {
          if (assembled.size !== 0) {
            assembled.delete(consumer);
            for (const ancestor of ancestorsOf(run, consumer)) assembled.delete(ancestor);
          }
          continue;
        }
      }
      notifyWeaveEntry(run, consumer);
    }
  }

  if (
    producer.type === 'scope' &&
    task.phase === 'project' &&
    !executions.get(producer)?.retainedChildren &&
    !compareProperties(
      producer.current?.compile?.value.layout.overall.transforms,
      executions.get(producer)!.scope!.transforms,
      { depth: 2 },
    )
  ) {
    // 后代局部几何可以复用，世界投影变化只通知其实际消费者
    for (const entry of descendants(run, producer)) {
      if (entry.type === 'path' || entry.type === 'composite') notifyWeaveEntry(run, entry);
      for (const consumer of transaction.readState(entry).consumers)
        if (!ancestorsOf(run, consumer).includes(producer)) notifyWeaveEntry(run, consumer);
    }
  }
};
