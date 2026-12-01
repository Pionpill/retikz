import type { IRScene } from '@retikz/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ReconcilerMode, SceneReconciler } from '../../src';
import { compileTestResult } from '../helpers/compilation';

const scene: IRScene = {
  type: 'scene',
  version: 1,
  children: [
    {
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: [0, 0] },
        { type: 'step', kind: 'line', to: [80, 0] },
      ],
    },
  ],
};
const empty: IRScene = { type: 'scene', version: 1, children: [] };
beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => vi.useRealTimers());

it('首屏已可读取，预热不重复发布或推进版本', () => {
  const commit = vi.fn();
  const session = new SceneReconciler(
    {},
    {
      mode: ReconcilerMode.Incremental,
      target: { prepare: () => ({ commit, rollback: () => {}, dispose: () => {} }) },
    },
  );
  try {
    const initial = session.mount(scene);
    expect(initial.compilation.result).toEqual(compileTestResult(scene));
    expect(vi.getTimerCount()).toBe(1);
    vi.runAllTimers();
    expect(session.read()).toBe(initial);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(session.diagnostics()).toEqual([]);
  } finally {
    session.dispose();
  }
});

it('替换或释放会话取消待执行的旧准备', () => {
  const session = new SceneReconciler({}, { mode: ReconcilerMode.Incremental });
  session.mount(scene);
  expect(vi.getTimerCount()).toBe(1);
  const next = session.replace(empty);
  expect(vi.getTimerCount()).toBe(0);
  expect(session.read()).toBe(next);
  session.replace(scene);
  session.dispose();
  expect(vi.getTimerCount()).toBe(0);
});

it('目标提交失败不调度候选预热，旧结果仍可用', () => {
  let reject = false;
  const session = new SceneReconciler(
    {},
    {
      mode: ReconcilerMode.Incremental,
      target: {
        prepare: () => ({
          commit: () => {
            if (reject) throw new Error('rejected');
          },
          rollback: () => {},
          dispose: () => {},
        }),
      },
    },
  );
  try {
    const previous = session.mount(empty);
    reject = true;
    expect(() => session.replace(scene)).toThrow();
    expect(vi.getTimerCount()).toBe(0);
    expect(session.read()).toBe(previous);
    reject = false;
    session.replace(scene);
    expect(vi.getTimerCount()).toBe(1);
  } finally {
    session.dispose();
  }
});
