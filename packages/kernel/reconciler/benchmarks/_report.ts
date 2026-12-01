import type { BenchmarkReport } from '../../../../scripts/benchmarks/types';

/** 同一报告内的成对结果；缺失或失败不产生比值，不跨轮拼接 */
export const formatReconcilerComparison = (report: BenchmarkReport): string => {
  const scenarios = new Map(report.scenarios.map(scenario => [scenario.id.split(' > ').at(-1), scenario]));
  const matrix = new Map<string, Map<number, string>>();
  for (const [id, scenario] of scenarios) {
    if (!id?.startsWith('cache/')) continue;
    const [, domain, axis, op, n] = id.split('/');
    const key = [domain, axis, op === 'mount' ? '增量首屏' : (scenario.dimensions?.at(-1) ?? op)].join(' | ');
    const row = matrix.get(key) ?? new Map<number, string>();
    row.set(
      Number(n),
      scenario.execution === 'passed' && scenario.statistics ? scenario.statistics.p50.toFixed(4) : '失败',
    );
    matrix.set(key, row);
  }
  const cacheLines = matrix.size
    ? [
        '',
        '## 元素缓存矩阵（完整操作 P50，ms）',
        '',
        '| 元素 | N 的含义 | 操作与预期 | 1 | 10 | 100 | 1000 |',
        '| --- | --- | --- | ---: | ---: | ---: | ---: |',
        ...[...matrix].map(
          ([key, row]) => '| ' + key + ' | ' + [1, 10, 100, 1000].map(n => row.get(n) ?? '—').join(' | ') + ' |',
        ),
      ]
    : [];
  if (matrix.size && [...scenarios.keys()].every(id => id?.startsWith('cache/'))) return cacheLines.join('\n');
  const lines = [
    ...cacheLines,
    '\n## 首次编译模式对比',
    '',
    '两侧均计创建、mount 与结果返回；dispose 在计时外。各档预热数见测量配置，新会话不代表进程冷启动；单次档不计算倍率。差值是总成本差，不是某个阶段耗时。单位 ms。',
    '',
    '| 场景 | 非增量均值 | 增量首屏均值 | 均值差 | 均值倍率 | 非增量P50 | 增量首屏P50 | P50差 | P50倍率 |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];
  const paired = (first: string, second: string) => {
    const left = scenarios.get(first);
    const right = scenarios.get(second);
    if (left?.execution !== 'passed' || right?.execution !== 'passed' || !left.statistics || !right.statistics)
      return ['—', '—', '—', '—', '—', '—', '—', '—'].join(' | ');
    const a = left.statistics;
    const b = right.statistics;
    const ratio = (numerator: number, denominator: number) =>
      denominator > 0 ? `${(numerator / denominator).toFixed(2)}×` : '—';
    return [
      a.mean.toFixed(1),
      b.mean.toFixed(1),
      (b.mean - a.mean).toFixed(1),
      ratio(b.mean, a.mean),
      a.p50.toFixed(1),
      b.p50.toFixed(1),
      (b.p50 - a.p50).toFixed(1),
      ratio(b.p50, a.p50),
    ].join(' | ');
  };
  for (const [full, incremental] of [
    ['scene/mount-full/', 'scene/mount-incremental/'],
    ['reconciler/full/', 'reconciler/mount/'],
  ]) {
    const keys = new Set<string>();
    for (const id of scenarios.keys()) {
      if (!id || id.endsWith('/single')) continue;
      if (id.startsWith(full)) keys.add(id.slice(full.length));
      if (id.startsWith(incremental)) keys.add(id.slice(incremental.length));
    }
    for (const key of keys) lines.push(`| ${key} | ${paired(full + key, incremental + key)} |`);
  }
  lines.push(
    '',
    '## 增量更新策略对比',
    '',
    'auto 与强制 full 是独立的增量会话。full/auto 倍率大于 1 表示 auto 更快；不能将它等同非增量首次编译。缺失、未执行或失败的配对以 — 表示。单位 ms。',
    '',
    '| 场景 | auto均值 | full均值 | 均值差 | full/auto均值 | autoP50 | fullP50 | P50差 | full/auto P50 |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  );
  const updates = new Set(
    [...scenarios.keys()].flatMap(id => id?.match(/^reconciler\/update\/(.+)\/(auto|full)$/)?.slice(1, 2) ?? []),
  );
  for (const key of updates) {
    if (key.startsWith('composite/') && !scenarios.has('reconciler/update/' + key + '/full')) continue;
    lines.push(`| ${key} | ${paired(`reconciler/update/${key}/auto`, `reconciler/update/${key}/full`)} |`);
  }
  lines.push(
    '',
    '## 更新工作量（独立计时外验证）',
    '',
    '编译元素数是 trace 的 element-compile 工作量，不是访问总数、缓存命中率或阶段耗时。A/B 为两个真实状态；等值与空批次例外。',
    '',
    '| 场景/策略 | A元素数 | B元素数 | A叶图元 | B叶图元 | A资源 | B资源 | 直接变化元素数 | 正向操作数 | 反向操作数 | 正向编译数 | 反向编译数 |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  );
  for (const [id, scenario] of scenarios) {
    const observation = scenario.measurement?.observations;
    if (observation)
      lines.push(
        `| ${id} | ${['elementsA', 'elementsB', 'primitivesA', 'primitivesB', 'resourcesA', 'resourcesB', 'changedElements', 'patchesForward', 'patchesBackward', 'compiledForward', 'compiledBackward'].map(key => observation[key] ?? '—').join(' | ')} |`,
      );
  }
  return `${lines.join('\n')}\n`;
};
