/** DeferredPreparation 4 ms 分片预热流程图的双语标签 */
export const deferredWarmupFlowI18n = {
  zh: {
    mount: ['首帧增量挂载', '纯字面量路径登记懒闭包'],
    commit: ['会话提交发布', 'start() 启动空闲预热'],
    slice: ['4 ms 分片执行', 'setTimeout(0) 让出事件循环'],
    cancel: ['中断并丢弃队列', '新发布或 dispose() → cancel()'],
    done: ['targets 预热就绪', '未预热时首次读取同步兜底'],
    enqueue: 'enqueue',
    start: 'start',
    interrupt: '新发布/销毁',
    finish: '队列清空',
  },
  en: {
    mount: ['Initial incremental mount', 'Queue literal path thunks'],
    commit: ['Session commit published', 'start() schedules warmup'],
    slice: ['4 ms time-slice loop', 'setTimeout(0) yields event loop'],
    cancel: ['Cancel & drop remaining', 'New publish / dispose → cancel()'],
    done: ['targets warmed up', 'Sync fallback on early read'],
    enqueue: 'enqueue',
    start: 'start',
    interrupt: 'Publish/dispose',
    finish: 'Drained',
  },
} as const;
