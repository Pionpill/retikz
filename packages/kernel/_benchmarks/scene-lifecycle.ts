import { expect } from 'vitest';

import { defineBenchmark } from '../../../scripts/benchmarks/scenario';
import type { IRScene } from '../core/src';
import type { CompileResult, ReconcilerMode, ReconcilerResult, WeaveBatch } from '../reconciler/src';
import { createSceneEdit, sceneEdits } from './scene-edits';
import type { SceneCase } from './scenes';
import { sharedSceneCases } from './scenes';

type Session = { dispose: () => void; diagnostics: () => ReadonlyArray<unknown> };
/** prepare 只构造本层作者输入；转换、归一化、编译和提交均由各包的真实入口执行 */
export interface SceneBenchmarkEntry<Input, Mounted extends Session> {
  id: 'reconciler-ir' | 'vanilla-ir' | 'vanilla-input' | 'react-jsx';
  prepare: (ir: IRScene) => Input;
  mount: (input: Input, mode: ReconcilerMode) => Mounted;
  read: (session: Mounted) => ReconcilerResult;
  replace: (session: Mounted, input: Input) => void;
}

/** 这些有效图不应靠诊断恢复来产出看似正确的图元数 */
const verifyDiagnostics = (session: Session, frame: ReconcilerResult) => {
  expect(frame.compilation.diagnostics).toHaveLength(0);
  expect(session.diagnostics()).toHaveLength(0);
};

const phases = {
  'mount-full': '全量首屏',
  'mount-incremental': '增量首屏',
  'update-batch': '增量更新（batch）',
  'update-replace': '增量会话整份替换（replace）',
};

/** ID 跨包同构；列数沿用各包的专项报告格式 */
const identity = (spec: SceneCase, phase: keyof typeof phases, entry: string, edit?: (typeof sceneEdits)[number]) => ({
  id: ['scene', phase, spec.recipe, spec.count, edit?.id ?? 'initial', entry].join('/'),
  sampleLimit: spec.sampleLimit,
  dimensions:
    entry === 'reconciler-ir'
      ? [phases[phase], spec.label, edit?.label ?? '首次挂载', spec.size, entry]
      : [phases[phase] + ' · ' + entry, edit ? spec.label + ' · ' + edit.label : spec.label, spec.size],
});

/** 每个样本均新建指定模式的无宿主会话，到取得首个完整结果为止 */
export const defineSceneMounts = <Input, Mounted extends Session>(
  mode: ReconcilerMode,
  entry: SceneBenchmarkEntry<Input, Mounted>,
) => {
  for (const spec of sharedSceneCases) {
    defineBenchmark(
      identity(spec, mode === 'full' ? 'mount-full' : 'mount-incremental', entry.id),
      () => {
        const { ir, verify } = spec.create();
        const input = entry.prepare(ir);
        let session: Mounted | undefined;
        const dispose = () => {
          session?.dispose();
          session = undefined;
        };
        return {
          run: () => {
            session = entry.mount(input, mode);
            return entry.read(session).compilation.result;
          },
          verify,
          afterEach: () => {
            verifyDiagnostics(session!, entry.read(session!));
            dispose();
          },
          dispose,
        };
      },
      false,
      600_000,
    );
  }
};

/** 只有真实支持 Weave 的入口提供批次操作；其余入口提交整份声明 */
interface SceneBatchEntry<Mounted> {
  rootId: (session: Mounted) => string;
  update: (session: Mounted, batch: WeaveBatch) => void;
}

/** 每个样本只提交一次编辑。可逆修改在同一会话往返；定向插删在计时外恢复起点 */
export const defineSceneUpdates = <Input, Mounted extends Session>(
  entry: SceneBenchmarkEntry<Input, Mounted>,
  batchEntry?: SceneBatchEntry<Mounted>,
) => {
  for (const spec of sharedSceneCases) {
    for (const edit of sceneEdits.filter(candidate => candidate.recipe === spec.recipe)) {
      defineBenchmark(
        identity(spec, batchEntry ? 'update-batch' : 'update-replace', entry.id, edit),
        () => {
          const change = createSceneEdit(spec, edit.id);
          const remove = edit.id === 'remove-node-edge';
          const directional = remove || edit.id === 'insert-node-edge';
          const a = entry.prepare(change.a);
          const b = entry.prepare(change.b);
          let session: Mounted | undefined;
          let initial: CompileResult;
          let scopeId: string;
          let apply: () => void;
          let toB = false;
          let calls = 0;
          const dispose = () => {
            session?.dispose();
            session = undefined;
          };
          return {
            beforeEach: () => {
              if (!session) {
                session = entry.mount(remove ? b : a, 'incremental');
                const frame = entry.read(session);
                verifyDiagnostics(session, frame);
                initial = frame.compilation.result;
                if (batchEntry) scopeId = batchEntry.rootId(session);
              }
              toB = directional ? !remove : calls % 2 === 0;
              const current = session;
              if (batchEntry) {
                const batch = change.batch(scopeId, toB);
                apply = () => batchEntry.update(current, batch);
              } else {
                const input = toB ? b : a;
                apply = () => entry.replace(current, input);
              }
            },
            run: () => {
              apply();
              return entry.read(session!).compilation.result;
            },
            afterEach: () => {
              calls++;
              const frame = entry.read(session!);
              verifyDiagnostics(session!, frame);
              // 最后一个样本可能正好回到 A；首个 B 态也必须证明编辑真的发生
              if (calls === 1) change.verify(frame.compilation.result, toB, initial);
              if (directional) dispose();
            },
            verify: last => change.verify(last, toB, initial),
            dispose,
          };
        },
        false,
        600_000,
      );
    }
  }
};
