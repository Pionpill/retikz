/** 拓扑身份绑定流程图的双语标签 */
export const topologyBindingFlowI18n = {
  zh: {
    templateGroup: '版本无关路径模板（captureScene）',
    named: ['稳定具名实体', '[...parent, kind, id]'],
    candidate: ['匿名 / 生成 / 重名实体', '[...parent, "candidate", null, kind, index]'],
    resolver: ['注入提交版本号', 'resolveSceneTopology(provenance, rev)'],
    revision: ['实际提交版本号', 'revision'],
    topology: ['最终图元拓扑表', 'SceneOccurrence[] · SceneIdentity'],
  },
  en: {
    templateGroup: 'Revision-agnostic templates (captureScene)',
    named: ['Stable named owner', '[...parent, kind, id]'],
    candidate: ['Anonymous / generated / duplicate', '[...parent, "candidate", null, kind, index]'],
    resolver: ['Bind commit revision', 'resolveSceneTopology(provenance, rev)'],
    revision: ['Commit revision', 'revision'],
    topology: ['Final primitive topology', 'SceneOccurrence[] · SceneIdentity'],
  },
} as const;
