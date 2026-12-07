import type { CompileExpansionKind, CompileOccurrenceLocator } from '@retikz/core';
import { mergeLayoutBounds } from '@retikz/core';
import { encodePropertyPath, jsonStructuralEquals } from '@retikz/foundation';

import type { CompositeElementDispatcher } from '../../execute';
import { formatCompileOccurrence } from '../../execute';
import { captureWeaveContribution, materializeWeaveContribution } from '../contribution';
import {
  executeWeaveNode,
  executeWeaveCoordinate,
  executeWeavePath,
  executeWeaveScope,
  resolveWeaveScope,
} from '../element';
import type { WeaveCompositeStage, WeaveCompositeSlot } from '../shared';
import { createWeaveOutputState, appendWeaveOutput } from './output';

/** 创建本轮的生成输出缓存，不修改已提交阶段 */
export const createWeaveCompositeStage = (): WeaveCompositeStage => ({
  roots: new Map(),
  pages: new Map(),
});

// 位置索引只活在本轮 dispatcher；已提交的槽位不引用上一轮或本轮游标
type SlotCursor = {
  current?: WeaveCompositeSlot;
  next: WeaveCompositeSlot;
  positions?: Partial<Record<CompileExpansionKind, Array<SlotCursor | undefined>>>;
};

/** 将生成元素对接到作者元素的阶段，隔离试算和变换后重放的同一位置 */
export const createCompositeElementDispatcher = (
  current: WeaveCompositeStage | undefined,
  next: WeaveCompositeStage,
  placement: 'root' | 'nested' | 'probe' = 'nested',
): CompositeElementDispatcher => {
  const roots = new Map<string, SlotCursor>();
  let lastSource: CompileOccurrenceLocator['sourcePath'] | undefined;
  let lastRoot: SlotCursor;
  const slotOf = ({ sourcePath, expansionPath }: CompileOccurrenceLocator, explicitKey?: string | null) => {
    if (sourcePath !== lastSource) {
      // 同一展开树共享来源路径，只在切换来源时编码，不对每个子项序列化 occurrence
      const source = encodePropertyPath(sourcePath);
      let root = roots.get(source);
      if (!root) {
        root = { next: {}, current: current?.roots.get(source) };
        roots.set(source, root);
        next.roots.set(source, root.next);
      }
      lastSource = sourcePath;
      lastRoot = root;
    }
    let parent = lastRoot;
    for (let i = 0; i < expansionPath.length; i++) {
      const { kind, index } = expansionPath[i];
      const positions = ((parent.positions ??= {})[kind] ??= []);
      let child = positions[index];
      const key = i === expansionPath.length - 1 ? explicitKey : undefined;
      if (!child || key !== undefined) {
        const identity = key ?? String(index);
        const siblings = ((parent.next.children ??= {})[kind] ??= new Map());
        child = { next: {}, current: key === null ? undefined : parent.current?.children?.[kind]?.get(identity) };
        if (key !== null) siblings.set(identity, child.next);
        positions[index] = child;
      }
      parent = child;
    }
    return parent;
  };
  return {
    identify: slotOf,
    block:
      placement === 'probe'
        ? undefined
        : (runtime, output, frame, occurrence, input, layouts, compile, page) => {
            const pageKey = page ? formatCompileOccurrence(occurrence) : undefined;
            const slot = pageKey === undefined ? slotOf(occurrence) : undefined;
            const scopeBlock = slot?.current?.scopeBlock;
            const prior =
              pageKey !== undefined
                ? current?.pages.get(pageKey)
                : scopeBlock && jsonStructuralEquals(scopeBlock.position, occurrence.expansionPath)
                  ? scopeBlock.block
                  : undefined;
            const store = (block: NonNullable<typeof prior>) => {
              if (pageKey !== undefined) next.pages.set(pageKey, block);
              else slot!.next.scopeBlock = { position: occurrence.expansionPath, block };
            };
            const { namespaceStack } = runtime.state.execution;
            const { workspace } = runtime.state;
            const context = [
              frame.context.transformChains,
              frame.context.inheritance,
              frame.context.layout,
              frame.context.pathPrefix,
              frame.context.skipGeometries === true,
              frame.context.paintOnly,
              frame.context.pointerEvents,
              frame.context.collectPaintGeometry,
            ];
            let result;
            let reusable = false;
            if (
              prior &&
              prior.layouts.length === layouts.length &&
              layouts.every((layout, i) => layout === prior.layouts[i]) &&
              (page ? prior.input[0] === page : jsonStructuralEquals(prior.input, input)) &&
              jsonStructuralEquals(prior.context, context) &&
              !prior.contribution.bindings.some(binding => namespaceStack.hasLocalName(binding.id))
            ) {
              result = materializeWeaveContribution(runtime, output, prior.contribution);
              store(prior);
              reusable = true;
            } else {
              const state = createWeaveOutputState();
              const warnings = workspace.diagnosticCollector.warnings.length;
              const observed = { reference: false };
              const bindings = namespaceStack.captureFrameChanges(() =>
                namespaceStack.observeReferences(
                  () => {
                    observed.reference = true;
                  },
                  () => compile({ context: frame.context, state }),
                ),
              );
              const resources = {
                paints: workspace.paintRegistry.getResources(),
                clips: workspace.clipRegistry.getResources(),
              };
              if (
                !state.paths.length &&
                !observed.reference &&
                !state.artifacts.length &&
                warnings === workspace.diagnosticCollector.warnings.length &&
                !resources.paints.length &&
                !resources.clips.length
              ) {
                // ⚡源树根上的闭合输出页只向最终 Scene 交付可见包围盒；嵌套 Scope 仍保留逐项裁剪/投影输入
                if (
                  placement === 'root' &&
                  page &&
                  occurrence.expansionPath.length === 1 &&
                  occurrence.expansionPath[0].kind === 'output' &&
                  state.bounds.length > 1
                ) {
                  let bounds;
                  for (const item of state.bounds) bounds = mergeLayoutBounds(bounds, item.boundsPoints, item.shadow);
                  state.bounds.length = 0;
                  if (bounds)
                    state.bounds.push({
                      boundsPoints: [
                        [bounds.minX, bounds.minY],
                        [bounds.maxX, bounds.maxY],
                      ],
                    });
                }
                const contribution = captureWeaveContribution(
                  runtime,
                  output,
                  state,
                  bindings,
                  resources,
                  occurrence,
                  false,
                );
                store({ input, layouts, context, contribution });
                reusable = true;
              }
              frame.state.paths.push(...state.paths);
              result = state;
            }
            appendWeaveOutput(frame.state, result);
            return reusable;
          },
    probe(occurrence, replay) {
      const slot = slotOf(occurrence);
      const kind = replay ? 'replay' : 'probe';
      // 整块命中时保留对应重放阶段，供下轮发生位移时核对
      if (!replay && slot.current?.replay) slot.next.replay = slot.current.replay;
      const prior = slot.current?.[kind];
      const record = { elements: prior?.elements ?? createWeaveCompositeStage(), output: prior?.output };
      slot.next[kind] = record;
      return {
        current: prior?.output,
        begin: () => {
          if (prior) record.elements = createWeaveCompositeStage();
          record.output = undefined;
          return createCompositeElementDispatcher(prior?.elements, record.elements, 'probe');
        },
        store: output => {
          record.output = output;
        },
      };
    },
    node(local, occurrence, ir, irPath, frame) {
      const slot = slotOf(occurrence);
      const result = executeWeaveNode(local, ir, irPath, frame, slot.current?.node);
      slot.next.node = result;
      return result.compile.value;
    },
    coordinate(local, occurrence, ir, frame) {
      const slot = slotOf(occurrence);
      const result = executeWeaveCoordinate(local, ir, frame, slot.current?.coordinate);
      slot.next.coordinate = result;
      return result.compile.value;
    },
    path(local, pendingPath) {
      const slot = slotOf(pendingPath.occurrence);
      const result = executeWeavePath(local, pendingPath, slot.current?.path);
      slot.next.path = result;
      return result.compile.value;
    },
    resolveScope(local, occurrence, { children: _children, ...props }, irPath, frame, themePath) {
      return resolveWeaveScope(local, props, irPath, frame, slotOf(occurrence).current?.scope, themePath);
    },
    compileScope(local, occurrence, { children: _children, ...props }, frame, steps, diagnostics) {
      const slot = slotOf(occurrence);
      const result = executeWeaveScope(local, props, frame, steps, diagnostics, [], slot.current?.scope);
      slot.next.scope = result;
      return result.compile.value;
    },
  };
};
