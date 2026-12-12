import type { WeaveBatch } from '@retikz/reconciler';
import { compileToScene, normalizeScene, SceneRuntime } from '@retikz/vanilla';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../scripts/benchmarks/scenario';
import { benchmarkCompileOptions } from '../../_benchmarks/scene-options';
import { sharedSceneCases } from '../../_benchmarks/scenes';
import type { SceneCase } from '../../_benchmarks/scenes';
import { convertReactToInputScene } from '../src';
import { buildElementBatch } from '../src/container/element-batch';
import { createElementEdit, elementEdits } from './_element-edits';

type Change = ReturnType<typeof createElementEdit>;
const normalize = (jsx: Change['from']) => normalizeScene(convertReactToInputScene(jsx)).ir;
const mount = (ir: ReturnType<typeof normalize>) =>
  new SceneRuntime(ir, { compile: benchmarkCompileOptions, reconciler: { mode: 'incremental' } });

/** 对照独立全量编译，尤其检查重排后的顺序和深层 Scope 的实际输出。 */
const verifyFrame = (runtime: SceneRuntime, jsx: Change['to']) => {
  const expected = compileToScene(normalize(jsx), { compile: benchmarkCompileOptions });
  expect(runtime.current.compilation.diagnostics).toHaveLength(0);
  expect(runtime.diagnostics()).toHaveLength(0);
  expect(runtime.current.compilation.result.scene).toEqual(expected.scene);
};

const setupDiff = ({ from, to, patches }: Change) => {
  const before = normalize(from);
  const after = normalize(to);
  const runtime = mount(before);
  const observations = { patches: 0 };
  return {
    observations,
    run: () => buildElementBatch(runtime, before, after),
    verify: (batch: WeaveBatch | undefined) => {
      if (!batch) throw new Error('补丁推导意外退回整图替换');
      observations.patches = batch.patched.length;
      if (patches === undefined) expect(batch.patched.length).toBeGreaterThanOrEqual(2);
      else expect(batch.patched).toHaveLength(patches);
      if (batch.patched.length) runtime.update(batch);
      verifyFrame(runtime, to);
    },
    dispose: () => runtime.dispose(),
  };
};

/** 从预建 JSX 到已发布的无宿主结果；没有嵌入贡献或配置变化，等值声明不提交空批次。 */
const setupUpdate = (change: Change) => {
  const initial = normalize(change.from);
  const runtime = mount(initial);
  let previous = initial;
  let next = change.to;
  let revision = runtime.current.revision;
  let calls = 0;
  return {
    beforeEach: () => {
      if (change.directional && calls > 0) {
        runtime.replace(initial);
        previous = initial;
      }
      next = change.directional || calls % 2 === 0 ? change.to : change.from;
      revision = runtime.current.revision;
    },
    run: () => {
      const current = normalize(next);
      const batch = buildElementBatch(runtime, previous, current);
      if (!batch) throw new Error('补丁推导意外退回整图替换');
      if (batch.patched.length) runtime.update(batch);
      previous = current;
      return runtime.current;
    },
    afterEach: () => {
      if (runtime.current.revision !== revision + Number(change.patches !== 0)) throw new Error('提交版本不符合预期');
      if (++calls === 1) verifyFrame(runtime, next);
    },
    verify: (frame: SceneRuntime['current']) => {
      expect(frame).toBe(runtime.current);
      verifyFrame(runtime, next);
    },
    dispose: () => runtime.dispose(),
  };
};

const register = (spec: SceneCase, edit: keyof typeof elementEdits) => {
  const reference = spec.count === 10_000;
  if (reference && edit !== 'recolor') return;
  const identity = (phase: string, label: string) => ({
    id: `element-batch/${phase}/${spec.count}/${edit}`,
    dimensions: [label, elementEdits[edit], spec.size],
  });
  defineBenchmark(identity('diff', '归一化 IR → 补丁'), () => setupDiff(createElementEdit(spec, edit)), reference);
  defineBenchmark(
    identity('update', 'JSX → 推导并提交'),
    () => setupUpdate(createElementEdit(spec, edit)),
    reference,
    600_000,
  );
};

for (const spec of sharedSceneCases) {
  if (spec.recipe !== 'node' || spec.count > 10_000) continue;
  for (const edit of Object.keys(elementEdits) as Array<keyof typeof elementEdits>) register(spec, edit);
}
