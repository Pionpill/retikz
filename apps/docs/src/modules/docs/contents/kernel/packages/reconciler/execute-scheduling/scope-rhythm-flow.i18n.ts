/** Scope 嵌套三步节奏流程图的双语标签 */
export const scopeRhythmFlowI18n = {
  zh: {
    enter: ['1. 进入子树', '建子执行帧 · 传前置变换'],
    children: ['按序访问子项', '路径占位 · 节点登记'],
    settleGroup: '2. 先定 Scope，再填路径',
    compileScope: ['compileScope', '求出包络与最终变换'],
    patchGeo: ['补齐变换投影', '修正已登记几何与待定路径'],
    flushPaths: ['回填本层路径', '局部名称帧仍在栈顶'],
    nsFrame: ['局部名称帧（可选）', '进入压栈 · 回填后弹栈'],
    exit: ['3. 退出并上交', '汇总图元与边界至父帧'],
  },
  en: {
    enter: ['1. Enter subtree', 'Child frame & preliminary chain'],
    children: ['Visit children in order', 'Reserve paths · register nodes'],
    settleGroup: '2. Finalize Scope before paths',
    compileScope: ['compileScope', 'Resolve envelope & final transform'],
    patchGeo: ['Patch transforms', 'Update geometries & pending paths'],
    flushPaths: ['Flush local paths', 'Local namespace still active'],
    nsFrame: ['Local namespace (optional)', 'Push on enter · pop after flush'],
    exit: ['3. Exit & publish', 'Fold primitives & bounds to parent'],
  },
} as const;
