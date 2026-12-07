/** 按读取粒度止停传播流程图的双语标签 */
export const cutoffPropagationFlowI18n = {
  zh: {
    producer: ['生产者几何就绪', 'bindingsReady · notifyConsumers'],
    refCheck: ['普通消费者：比对读取粒度', 'position · anchor · boundary · layout'],
    refStop: ['通道未变：止停传播', '不入队，沿用旧输出'],
    interiorCheck: ['具名父 Scope：内部微移检测', '仅依赖 layout · isInteriorContribution'],
    interiorStop: ['跳过包络重算', '仅失效绘制组装缓存'],
    transformCheck: ['Scope 后置变换变更', 'project 阶段 transforms 变化'],
    transformTarget: ['定向唤醒受影响下游', '内部 Path / Composite · 外部消费者'],
    unchanged: '未变',
    interior: '严格在内',
    targeted: '定向广播',
  },
  en: {
    producer: ['Producer geometry ready', 'bindingsReady · notifyConsumers'],
    refCheck: ['Consumers: compare read kind', 'position · anchor · boundary · layout'],
    refStop: ['Channel same: cut off', 'Skip queue, keep old output'],
    interiorCheck: ['Named parent: interior check', 'layout only · isInteriorContribution'],
    interiorStop: ['Skip envelope recompute', 'Invalidate paint assembly only'],
    transformCheck: ['Scope post-transform changed', 'transforms changed in project'],
    transformTarget: ['Targeted downstream wake', 'Inner Paths / Composites · external'],
    unchanged: 'Same',
    interior: 'Interior',
    targeted: 'Targeted',
  },
} as const;
