/** 路径占位、回填与整图收尾流程图的双语标签 */
export const pathSchedulingI18n = {
  zh: {
    visit: ['扫描根子项', 'compileRootChildren'],
    passGroup: '一次声明序扫描',
    queue: ['路径占位入队', 'queuePathChild'],
    nodes: ['节点登记几何', 'assembleNode'],
    nsStack: ['名称栈查表', 'NamespaceStack'],
    fill: ['原位回填与排序', 'finishDrawing · assemblePaths'],
    scene: ['组装整图快照', 'finalizeSceneCompilation'],
  },
  en: {
    visit: ['Scan root children', 'compileRootChildren'],
    passGroup: 'Single declaration-order pass',
    queue: ['Reserve path slot', 'queuePathChild'],
    nodes: ['Register node geometry', 'assembleNode'],
    nsStack: ['Name lookup stack', 'NamespaceStack'],
    fill: ['Backfill & sort in place', 'finishDrawing · assemblePaths'],
    scene: ['Finalize scene snapshot', 'finalizeSceneCompilation'],
  },
} as const;
