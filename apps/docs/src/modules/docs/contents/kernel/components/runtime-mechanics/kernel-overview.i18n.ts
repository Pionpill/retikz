export const kernelOverviewI18n = {
  zh: {
    host: ['组装层', 'react / vanilla 收集与规范化'],
    computeGroup: '计算层',
    reconciler: ['调度与协调', '@retikz/reconciler'],
    core: ['契约与编译', '@retikz/core'],
    base: ['基座层', 'foundation / math / tex'],
    scene: ['Scene 快照', '后端无关的编译结果'],
    render: ['渲染层', '@retikz/render · SVG / Canvas'],
  },
  en: {
    host: ['Assembly layer', 'react / vanilla normalization'],
    computeGroup: 'Computation layer',
    reconciler: ['Scheduling & weave', '@retikz/reconciler'],
    core: ['Contracts & compile', '@retikz/core'],
    base: ['Foundation layer', 'foundation / math / tex'],
    scene: ['Scene snapshot', 'Backend-agnostic output'],
    render: ['Render layer', '@retikz/render · SVG / Canvas'],
  },
} as const;
