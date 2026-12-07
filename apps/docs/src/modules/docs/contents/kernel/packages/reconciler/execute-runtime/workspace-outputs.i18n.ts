/** 展示工作区三类产物各自去向的双语标签 */
export const workspaceOutputsI18n = {
  zh: {
    wsGroup: '工作区（WorkspaceCompileState）',
    boundary: ['连接面缓存', 'boundaryStore'],
    point: ['路径求端点复用', 'A.right · anchor query'],
    resources: ['图元引用资源', 'paintRegistry · clipRegistry'],
    scene: ['写入场景资源表', 'scene.resources'],
    warnings: ['本次计算诊断', 'diagnosticCollector'],
    snapshot: ['随快照排序发布', 'snapshot.diagnostics'],
  },
  en: {
    wsGroup: 'WorkspaceCompileState',
    boundary: ['Boundary cache', 'boundaryStore'],
    point: ['Reused by path endpoints', 'A.right · anchor query'],
    resources: ['Referenced resources', 'paintRegistry · clipRegistry'],
    scene: ['Collected for renderers', 'scene.resources'],
    warnings: ['Warnings from this run', 'diagnosticCollector'],
    snapshot: ['Published on snapshot', 'snapshot.diagnostics'],
  },
} as const;
