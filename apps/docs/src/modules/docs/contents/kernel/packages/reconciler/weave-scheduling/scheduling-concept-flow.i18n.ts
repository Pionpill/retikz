/** 拓扑关系与依赖调度概念流程图的双语标签 */
export const schedulingConceptFlowI18n = {
  zh: {
    edit: ['局部改动输入', '只标记直接编辑的条目'],
    graph: ['查拓扑依赖图', '记录谁读了谁、读了哪部分'],
    pull: ['按需拉起上游', '读到未就绪目标时同步算完'],
    verify: ['核对读取内容', '只比对消费者关心的属性'],
    stop: ['结果未变：止停复用', '跳过下游，直接沿用旧产出'],
    update: ['重算并拼回场景', '更新局部贡献，复用其余兄弟'],
    unchanged: '未变',
    changed: '已变',
  },
  en: {
    edit: ['Local edit input', 'Mark only directly edited entries'],
    graph: ['Query dependency graph', 'Who reads whom & which geometry'],
    pull: ['Pull upstream on demand', 'Compute unread targets inline'],
    verify: ['Verify read channel', 'Compare only consumed geometry'],
    stop: ['Unchanged: stop & reuse', 'Skip downstream, keep old output'],
    update: ['Recompute & reassemble', 'Patch local output, reuse siblings'],
    unchanged: 'Same',
    changed: 'Changed',
  },
} as const;
