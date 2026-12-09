export const updateOverviewI18n = {
  zh: {
    trigger: ['宿主更新', '状态 / 属性 / 配置变化'],
    targetOnly: ['仅刷新目标', 'updateTarget · 跳过重编译'],
    batch: ['局部元素批次', 'update(batch) · 增量复用'],
    replace: ['完整场景替换', 'replace · 全量重编'],
    commit: ['原子提交', '成功发布新帧，失败保留旧帧'],
  },
  en: {
    trigger: ['Host update', 'State / props / config change'],
    targetOnly: ['Target refresh', 'updateTarget · skip compile'],
    batch: ['Element batch', 'update(batch) · reuse cache'],
    replace: ['Full replace', 'replace · full recompile'],
    commit: ['Atomic commit', 'Publish or keep previous frame'],
  },
} as const;
