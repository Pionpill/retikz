/** 原子预检与重放提交流程图的双语标签 */
export const replayCommitFlowI18n = {
  zh: {
    preflight: ['原子预检输出句柄', '归属 · 单次 used · 预降级 clip'],
    drift: ['核对放置环境', 'defaults · theme 是否漂移'],
    rematerialize: ['环境变化时重新试算', 'materialize()'],
    mergeGroup: '合并试算事务（commitCompositeReplay）',
    wrap: ['导入资源并包装 Group', 'transforms · clip'],
    project: ['投影名称与边界', 'namespaceChanges · bounds'],
    relocate: ['重定位元信息', 'warnings · artifacts · provenance'],
    parent: ['汇入父执行帧', 'SubtreeCompileState'],
  },
  en: {
    preflight: ['Atomic preflight', 'owner · single-use · clip lowering'],
    drift: ['Check placement env', 'defaults · theme drift'],
    rematerialize: ['Re-materialize on drift', 'materialize()'],
    mergeGroup: 'Merge replay (commitCompositeReplay)',
    wrap: ['Import resources & wrap', 'transforms · clip'],
    project: ['Project names & bounds', 'namespaceChanges · bounds'],
    relocate: ['Relocate metadata', 'warnings · artifacts · provenance'],
    parent: ['Publish to parent frame', 'SubtreeCompileState'],
  },
} as const;
