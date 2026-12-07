import type { Lang } from '@/i18n';

export const foundationPackageOverviewI18n = {
  zh: {
    pkgDesc: '全仓底层原子工具、标量 Schema 与错误骨架',
    modulesTitle: 'Modules · 能力模块',
    exportsTitle: 'Exports · 根入口导出',
    depsTitle: 'Dependencies · 上游依赖',
    modTypes: '类型工具与基础 Schema',
    modData: 'JSON 快照与属性路径',
    modUtils: 'ID、静态颜色与追踪',
    modError: '结构化错误与标量断言',
    errorDesc: '子模块：错误契约与守卫',
    dataDesc: '子模块：快照、路径与校验',
  },
  en: {
    pkgDesc: 'Bottom-layer utilities, scalar schemas & error base',
    modulesTitle: 'Modules',
    exportsTitle: 'Exports (root entry)',
    depsTitle: 'Dependencies',
    modTypes: 'Type helpers & schemas',
    modData: 'JSON snapshots & paths',
    modUtils: 'IDs, CSS colors & traces',
    modError: 'Error base & assertions',
    errorDesc: 'Sub-module: error contract & guards',
    dataDesc: 'Sub-module: snapshots, paths & schemas',
  },
} as const satisfies Record<Lang, Record<string, string>>;
