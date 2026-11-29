import type { BenchmarkReport, BenchmarkScenario } from '../../../../scripts/benchmarks/types';

/** 对齐同次 Chromium 报告的场景和规模；不拼接跨环境或失败样本 */
export const compareBackends = (report: BenchmarkReport) => {
  const rows = new Map<string, Map<string, BenchmarkScenario>>();
  for (const scenario of report.scenarios) {
    const [backend, mode, ...fields] = scenario.dimensions ?? [];
    if (mode !== '全量' && mode !== '更新') continue;
    const key = [mode, ...fields].join(' | ');
    const pair = rows.get(key) ?? new Map<string, BenchmarkScenario>();
    pair.set(backend, scenario);
    rows.set(key, pair);
  }
  if (!rows.size) return '';
  const lines = [
    '',
    '## 同一场景的后端对照',
    '',
    'P50 单位为 ms；万级只作参考。规模为主体数，叶图元与指令为 B 帧宿主内容，不含资源内部图元。',
    '',
    '| 模式 | 场景 | 变化 | 主体数 | 叶图元 | 路径指令 | 资源数 | SVG P50 | Canvas P50 |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];
  const latency = (s?: BenchmarkScenario) => (s?.execution === 'passed' ? (s.statistics?.p50.toFixed(1) ?? '—') : '—');
  for (const key of [...rows.keys()].sort()) {
    const pair = rows.get(key)!;
    const svg = pair.get('svg'),
      canvas = pair.get('canvas');
    const counts = svg?.measurement?.observations ?? canvas?.measurement?.observations;
    lines.push(
      '| ' +
        [
          key,
          counts?.leaves ?? '—',
          counts?.commands ?? '—',
          counts?.resources ?? '—',
          latency(svg),
          latency(canvas),
        ].join(' | ') +
        ' |',
    );
  }
  return lines.join('\n') + '\n';
};
