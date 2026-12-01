import { CompositeBaseSchema, defineComposite, naturalLayoutProposal } from '@retikz/core';
import type { CompositeOutputPatch, IRCoordinate, IRNode, IRPath, IRScene } from '@retikz/core';
import type { CompileOptions } from '@retikz/reconciler';
import { expect } from 'vitest';
import { boolean, literal, number } from 'zod';

import { benchmarkCompileOptions } from '../../../_benchmarks/scene-options';
import { createBenchmarkNode } from '../reconcile/_execution';
import { compileBenchmarkSnapshot } from '../reconcile/_snapshot';
import { createUpdateWorkload, updateChild } from '../reconcile/_update-workload';

type Slot = { x: number; width: number; fill: string; node: IRNode; path: IRPath };
type CollectionMemo = { slots: ReadonlyArray<Slot>; paint: boolean; wide: boolean };
// 一格包含正文节点与背景线；每格独立 Scope，末格发布坐标供外部 Path 引用
const collection = (mode: 'plain' | 'keyed' | 'patches', reuseSlots = true) =>
  defineComposite({
    namespace: 'benchmark',
    type: 'collection',
    schema: CompositeBaseSchema.extend({
      namespace: literal('benchmark'),
      type: literal('collection'),
      count: number(),
      paint: boolean(),
      wide: boolean(),
    }),
    compile: (input, ctx, memo?: CollectionMemo) => {
      const pivot = Math.floor(input.count / 2);
      const render = (i: number, x: number) => {
        const middle = i === Math.floor(input.count / 2);
        const width = middle && input.wide ? 120 : 80;
        const fill = middle && input.paint ? 'red' : 'blue';
        let slot = reuseSlots ? memo?.slots[i] : undefined;
        if (!slot || slot.width !== width || slot.fill !== fill || slot.x !== x) {
          const node: IRNode = { ...createBenchmarkNode(i), position: [x, 0], layout: { width }, style: { fill } };
          const path: IRPath = {
            type: 'path',
            children: [
              { type: 'step', kind: 'move', to: [x, 0] },
              { type: 'step', kind: 'line', to: [x + width, 0] },
            ],
          };
          slot = { x, width, fill, node, path };
        }
        return slot;
      };
      const scope = (i: number, slot: Slot) => {
        const x = slot.x + slot.width;
        const endpoint: IRCoordinate = { type: 'coordinate', id: 'end', position: [x, 0] };
        const node = mode === 'plain' ? slot.node : { ...slot.node, key: 'body' };
        const group = ctx.createScope(
          mode === 'plain' ? {} : { key: String(i) },
          i === input.count - 1 ? [node, slot.path, endpoint] : [node, slot.path],
        );
        return group;
      };
      if (mode === 'patches' && ctx.canPatch && memo?.slots.length === input.count) {
        const patches: Array<CompositeOutputPatch> = [];
        if (memo.wide !== input.wide) {
          let x = pivot * 80;
          for (let i = pivot; i < input.count; i++) {
            const slot = render(i, x);
            patches.push({ kind: 'replace', parent: String(i), content: scope(i, slot) });
            x += slot.width;
          }
        } else if (memo.paint !== input.paint) {
          patches.push({
            kind: 'replace',
            parent: String(pivot),
            target: 'body',
            content: render(pivot, pivot * 80).node,
          });
        }
        return { patches, memo: { slots: memo.slots, wide: input.wide, paint: input.paint } };
      }
      const slots: Array<Slot> = [];
      let x = 0;
      const children = Array.from({ length: input.count }, (_, i) => {
        const slot = render(i, x);
        slots.push(slot);
        x += slot.width;
        return scope(i, slot);
      });
      return { children, memo: { slots, wide: input.wide, paint: input.paint } };
    },
  });

// N 个独立试算结果各自重放；只有中间节点读取外部 anchor
const layout = defineComposite({
  namespace: 'benchmark',
  type: 'layout',
  schema: CompositeBaseSchema.extend({
    namespace: literal('benchmark'),
    type: literal('layout'),
    count: number(),
    paint: boolean(),
  }),
  compile: (input, ctx) => ({
    children: Array.from({ length: input.count }, (_, i) => {
      const middle = i === Math.floor(input.count / 2);
      const node: IRNode = {
        ...createBenchmarkNode(i),
        ...(middle
          ? { position: { of: 'anchor', direction: 'right' as const }, style: { fill: input.paint ? 'red' : 'blue' } }
          : {}),
      };
      const measured = ctx.layoutChild(node, naturalLayoutProposal);
      if (measured.kind === 'failed') return ctx.raise(measured.failure);
      return ctx.replay(measured.result);
    }),
  }),
});

/** 混合输出与布局试算共用的编译配置 */
export const generatedOptions: CompileOptions = {
  ...benchmarkCompileOptions,
  composites: [collection('plain'), layout],
};
/** 相同输入、输出与操作下分别测量 keyed 完整声明和局部替换 */
export const keyedOptions = (mode: 'keyed' | 'patches'): CompileOptions => ({
  ...benchmarkCompileOptions,
  composites: [collection(mode), layout],
});
/** 相同 keyed 输出路径，仅切换作者对旧 slot 的读取；不改变 Weave 策略 */
export const collectionMemoOptions = (reuseSlots: boolean): CompileOptions => ({
  ...benchmarkCompileOptions,
  composites: [collection('keyed', reuseSlots)],
});

/** 仅观察上述 collection 自己创建并提交的 memo，不读取其它定义的私有状态 */
export const collectionMemoNodes = (memo: object) => (memo as CollectionMemo).slots.map(slot => slot.node);

type CollectionChange = 'equal' | 'paint' | 'width';
type LayoutChange = 'paint' | 'position';
/** 同一作者位置交替替换完整声明或支撑坐标，不在计时内构造输入 */
export const createGeneratedUpdate = (
  count: number,
  kind: 'collection' | 'layout',
  change: CollectionChange | LayoutChange,
) => {
  const make = (on: boolean) => {
    const anchor: IRCoordinate = {
      type: 'coordinate',
      id: 'anchor',
      position: [on && change === 'position' ? 10 : 0, 0],
    };
    const declaration =
      kind === 'collection'
        ? {
            namespace: 'benchmark',
            type: 'collection',
            count,
            paint: on && change === 'paint',
            wide: on && change === 'width',
          }
        : { namespace: 'benchmark', type: 'layout', count, paint: on && change === 'paint' };
    const endpoint: IRPath = {
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: [0, 0] },
        { type: 'step', kind: 'line', to: { id: 'end' } },
      ],
    };
    const scene: IRScene = {
      type: 'scene',
      version: 1,
      children: kind === 'collection' ? [anchor, declaration, endpoint] : [anchor, declaration],
    };
    return { scene, input: change === 'position' ? anchor : declaration };
  };
  const a = make(false),
    b = make(true);
  const index = change === 'position' ? 0 : 1;
  return createUpdateWorkload(
    [a.scene, b.scene],
    root => [[updateChild(root, index, b.input)], [updateChild(root, index, a.input)]],
    1,
    change === 'equal' ? 'equal' : 'real',
  );
};

/** 用独立非增量输出比对完整结果；混合树还须发布末格坐标 */
export const createGeneratedMount = (count: number, kind: 'collection' | 'layout') => {
  const ir = createGeneratedUpdate(count, kind, 'paint').states[0];
  const expected = compileBenchmarkSnapshot(ir, generatedOptions).result;
  if (kind === 'collection') {
    const path = expected.scene.primitives.at(-1);
    expect(path?.type === 'path' && path.commands.at(-1)).toMatchObject({ to: [count * 80, 0] });
  }
  return { ir, verify: (result: typeof expected) => expect(result).toEqual(expected) };
};
