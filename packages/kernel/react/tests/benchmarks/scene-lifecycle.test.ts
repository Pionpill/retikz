import type { CompileResult } from '@retikz/reconciler';
import { SceneReconciler } from '@retikz/reconciler';
import { normalizeScene } from '@retikz/vanilla';
import { expect, it, vi } from 'vitest';

import type { BenchmarkExecution } from '../../../../../scripts/benchmarks/scenario';
import type { BenchmarkIdentity } from '../../../../../scripts/benchmarks/types';
import { createSceneEdit, sceneEdits } from '../../../_benchmarks/scene-edits';
import { benchmarkCompileOptions } from '../../../_benchmarks/scene-options';
import { sceneLifecycleBudget } from '../../../_benchmarks/scene-scales';
import { sharedSceneCases } from '../../../_benchmarks/scenes';
import { compileBenchmarkSnapshot } from '../../../reconciler/benchmarks/reconcile/_snapshot';
import '../../../reconciler/benchmarks/scene/mount-full.bench';
import '../../../reconciler/benchmarks/scene/mount-incremental.bench';
import '../../../reconciler/benchmarks/scene/update.bench';
import '../../../vanilla/benchmarks/scene/mount-full.bench';
import '../../../vanilla/benchmarks/scene/mount-incremental.bench';
import '../../../vanilla/benchmarks/scene/update.bench';
import { createSceneJsx } from '../../benchmarks/_scene-inputs';
import '../../benchmarks/scene/mount-full.bench';
import '../../benchmarks/scene/mount-incremental.bench';
import '../../benchmarks/scene/update.bench';
import { convertReactToInputScene } from '../../src';

// 只收集九个真实文件的注册。百级行执行公开调用做功能断言，不启动采样
const { rows } = vi.hoisted(() => ({
  rows: [] as Array<{ identity: BenchmarkIdentity; setup: () => BenchmarkExecution<CompileResult> }>,
}));
vi.mock('../../../../../scripts/benchmarks/scenario', () => ({
  defineBenchmark: (identity: BenchmarkIdentity, setup: () => BenchmarkExecution<CompileResult>) =>
    rows.push({ identity, setup }),
}));

it('所有入口有相同的首屏配方、编辑和四个档位，只有真正的 batch 入口多一列', () => {
  const entries = ['reconciler-ir', 'vanilla-ir', 'vanilla-input', 'react-jsx'];
  const expected = new Map<string, number | undefined>();
  for (const [count, limit] of [
    [100, undefined],
    [1000, undefined],
    [10000, 10],
    [100000, 1],
  ] as const) {
    for (const entry of entries) {
      for (const mode of ['full', 'incremental']) {
        for (const recipe of ['node', 'path', 'sparse'])
          expected.set(`scene/mount-${mode}/${recipe}/${count}/initial/${entry}`, limit);
      }
      for (const [recipe, edit] of [
        ['node', 'equal-node'],
        ['node', 'recolor-node'],
        ['path', 'move-path-end'],
        ['sparse', 'move-connected-node'],
        ['sparse', 'insert-node-edge'],
        ['sparse', 'remove-node-edge'],
      ]) {
        expected.set(`scene/update-replace/${recipe}/${count}/${edit}/${entry}`, limit);
        if (entry === 'reconciler-ir' || entry === 'vanilla-ir')
          expected.set(`scene/update-batch/${recipe}/${count}/${edit}/${entry}`, limit);
      }
    }
  }
  expect(rows).toHaveLength(expected.size);
  expect(new Map(rows.map(({ identity }) => [identity.id, identity.sampleLimit]))).toEqual(expected);
  for (const { identity } of rows) {
    expect(identity.dimensions).toHaveLength(identity.id.endsWith('/reconciler-ir') ? 5 : 3);
    const reportId = 'example.bench.ts > ' + identity.id + (identity.sampleLimit === 1 ? '/single' : '');
    expect(sceneLifecycleBudget(reportId) === undefined).toBe(identity.sampleLimit === 1);
  }
});

const small = sharedSceneCases.filter(spec => spec.count === 100);
const full = (ir: Parameters<typeof compileBenchmarkSnapshot>[0]) =>
  compileBenchmarkSnapshot(ir, benchmarkCompileOptions).result;

it('百级三种配方的 IR、Input 和 JSX 等价，两种首屏模式的四个入口均得到独立全量结果', () => {
  for (const spec of small) {
    const { ir } = spec.create();
    expect(normalizeScene({ type: 'scene', children: ir.children }).ir).toEqual(ir);
    expect(normalizeScene(convertReactToInputScene(createSceneJsx(ir))).ir).toEqual({
      ...ir,
      children: ir.children.map(child => ({ ...child, key: child.id })),
    });
    const expected = full(ir);
    const matching = rows.filter(
      ({ identity }) => identity.id.startsWith('scene/mount-') && identity.id.includes('/' + spec.recipe + '/100/'),
    );
    expect(matching).toHaveLength(8);
    for (const { setup, identity } of matching) {
      const execution = setup();
      const replace = vi.spyOn(SceneReconciler.prototype, 'replace');
      try {
        const result = execution.run();
        expect(result).toEqual(expected);
        execution.verify(result);
        expect(replace).toHaveBeenCalledTimes(1);
        // 只有增量模式的已挂载会话能公开查询根 Scope
        const session = replace.mock.contexts[0];
        if (!(session instanceof SceneReconciler)) throw new Error('首屏未使用真实协调器');
        if (identity.id.startsWith('scene/mount-incremental/'))
          expect(session.getScopeId()).toEqual(expect.any(String));
        else expect(() => session.getScopeId()).toThrow();
      } finally {
        replace.mockRestore();
        execution.afterEach?.();
        execution.dispose?.();
      }
    }
  }
});

it('六种常见编辑逐次对照独立全量图；计时内只有一次 batch 或 replace，定向插删不混入逆操作', () => {
  for (const edit of sceneEdits) {
    const spec = small.find(scene => scene.recipe === edit.recipe)!;
    const change = createSceneEdit(spec, edit.id);
    const a = full(change.a);
    const b = full(change.b);
    if (edit.id === 'equal-node') {
      expect(b).toEqual(a);
      expect(change.a.children[50]).not.toBe(change.b.children[50]);
    } else expect(b).not.toEqual(a);
    if (edit.id === 'move-connected-node')
      expect(b.scene.primitives.find(item => item.id === 'edge-5')).not.toEqual(
        a.scene.primitives.find(item => item.id === 'edge-5'),
      );
    const matching = rows.filter(({ identity }) => identity.id.includes('/100/' + edit.id + '/'));
    expect(matching).toHaveLength(6);
    for (const { setup, identity } of matching) {
      const batch = identity.id.startsWith('scene/update-batch/');
      const directional = edit.id === 'insert-node-edge' || edit.id === 'remove-node-edge';
      const submits = vi.spyOn(SceneReconciler.prototype, 'update');
      const replaces = vi.spyOn(SceneReconciler.prototype, 'replace');
      const execution = setup();
      try {
        expect(submits).not.toHaveBeenCalled();
        expect(replaces).not.toHaveBeenCalled();
        for (let iteration = 0; iteration < 2; iteration++) {
          submits.mockClear();
          replaces.mockClear();
          execution.beforeEach?.();
          expect(submits).not.toHaveBeenCalled();
          expect(replaces).toHaveBeenCalledTimes(iteration === 0 || directional ? 1 : 0);
          replaces.mockClear();
          const result = execution.run();
          if (batch) expect(submits.mock.calls[0][0].patched.length).toBeGreaterThan(0);
          const toB = edit.id === 'insert-node-edge' || (edit.id !== 'remove-node-edge' && iteration === 0);
          expect(result).toEqual(toB ? b : a);
          execution.afterEach?.();
          execution.verify(result);
          expect(submits).toHaveBeenCalledTimes(batch ? 1 : 0);
          expect(replaces).toHaveBeenCalledTimes(batch ? 0 : 1);
        }
      } finally {
        submits.mockRestore();
        replaces.mockRestore();
        execution.dispose?.();
      }
    }
  }
});
