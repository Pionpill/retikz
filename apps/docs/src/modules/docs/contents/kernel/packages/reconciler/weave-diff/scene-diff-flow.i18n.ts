/** Weave 场景补丁三级差分流程图的双语标签 */
export const sceneDiffFlowI18n = {
  zh: {
    changed: ['接收变更作者与新 Scene', 'changed: ReadonlySet<WeaveEntry>'],
    tierGroup: '三级递进差分路径',
    retained: ['路径 1：单图元就地比对', 'prepareRetained()'],
    region: ['路径 2：单作者连续区间', 'collectRegion()'],
    collect: ['路径 3：剪枝收集（跳过干净子树）', 'collect()'],
    lis: ['LIS 最小移动与根补丁', 'finish() · retainOrderedRows()'],
    commit: ['输出 SceneCommit 与延迟 publish', 'PreparedWeaveSceneOutput'],
  },
  en: {
    changed: ['Changed authors & next Scene', 'changed: ReadonlySet<WeaveEntry>'],
    tierGroup: 'Three-tier diffing paths',
    retained: ['Tier 1: single-primitive fast path', 'prepareRetained()'],
    region: ['Tier 2: contiguous author region', 'collectRegion()'],
    collect: ['Tier 3: pruned tree collection', 'collect()'],
    lis: ['LIS minimal moves & root patches', 'finish() · retainOrderedRows()'],
    commit: ['SceneCommit + deferred publish', 'PreparedWeaveSceneOutput'],
  },
} as const;
