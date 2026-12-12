import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { expect, inject, test } from 'vitest';

import { sampling } from '../../../../scripts/benchmarks/sampling';

const execute = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));

// 共享 defineBenchmark 只支持同步操作。沿用相同的固定轮次与报告元数据，交给 Tinybench 记录子进程内的异步工厂耗时。
for (const mode of ['cold', 'warm'] as const) {
  const id = 'startup/' + mode;
  test(id, { timeout: 240_000 }, async ({ bench, task }) => {
    task.meta.benchmarkDimensions = ['引擎初始化', mode === 'cold' ? '模块冷启动' : '已初始化一次', 'base'];
    task.meta.benchmarkPhase = inject('benchmarkPhase') ?? 'latency';
    if (task.meta.benchmarkPhase === 'allocation') {
      task.meta.allocation = {
        status: 'skipped',
        calls: 0,
        warmupCalls: 0,
        sampleCount: 0,
        samplingInterval: 0,
        reason: '隔离进程内异步初始化，无法由当前进程的同步分配栈归因',
      };
      return;
    }
    const measurement = { mode: 'normal' as const, sampling, calls: 0 };
    task.meta.measurement = measurement;
    const expected = sampling.iterations + sampling.warmupIterations;
    const durations: Array<number> = [];
    const result = await bench(id, { async: true }, async () => {
      if (++measurement.calls > expected) throw new Error('初始化采样次数超限');
      const { stdout } = await execute(process.execPath, ['benchmarks/_startup.js', mode], {
        cwd: root,
        windowsHide: true,
        timeout: 20_000,
      });
      const elapsed = Number(stdout);
      if (!Number.isFinite(elapsed) || elapsed <= 0) throw new Error('未取得有效初始化耗时');
      durations.push(elapsed);
      return { overriddenDuration: elapsed };
    }).run(sampling);
    expect(measurement.calls).toBe(expected);
    expect(result.latency.samples?.toSorted((a, b) => a - b)).toEqual(
      durations.slice(sampling.warmupIterations).sort((a, b) => a - b),
    );
  });
}
