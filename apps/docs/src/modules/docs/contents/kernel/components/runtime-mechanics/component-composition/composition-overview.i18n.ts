export const compositionOverviewI18n = {
  zh: {
    levelsGroup: '三种组合入口',
    jsx: ['JSX 封装', '<Layout> 收集期展开'],
    sugar: ['Sugar 语法糖', '规范化期展开为原语'],
    composite: ['Tier 2 Composite', '命名空间 IR + 扩展贡献'],
    reconciler: ['Reconciler 调度与下沉', '查定义、求值并缓存'],
    registry: ['定义与运行时绑定', '注册表 / 运行时输入'],
    core: ['Core 契约与编译', '校验并编译标准原语'],
    scene: ['Scene → Render', '后端只绘制标准图元'],
  },
  en: {
    levelsGroup: 'Composition levels',
    jsx: ['JSX wrapper', 'Expanded in <Layout>'],
    sugar: ['Authoring sugar', 'Expanded to primitives'],
    composite: ['Tier 2 Composite', 'Namespaced IR + defs'],
    reconciler: ['Reconciler lowering', 'Lookup, evaluate & cache'],
    registry: ['Defs & bindings', 'Registry / runtime inputs'],
    core: ['Core contracts', 'Compile lowered primitives'],
    scene: ['Scene → Render', 'Primitives only'],
  },
} as const;
