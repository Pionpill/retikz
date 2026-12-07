/** Weave 同步任务队列与依赖传播流程图的双语标签 */
export const weaveQueueFlowI18n = {
  zh: {
    entry: ['接收初始受影响集合', 'WeaveTracker.requestedEntries'],
    flush: ['顺序推进待检任务', 'WeaveTaskQueue.flush()'],
    require: ['读取点同步拉起生产者', 'lookup → ensure → require()'],
    notify: ['按读取粒度核对消费者', 'notifyConsumers · compareGeometry'],
    cutoff: ['通道未变：止停传播', 'channelChanged === false'],
    assemble: ['祖先重装与 32 项根分块', 'collectWeaveRootBlocks'],
    deferred: ['提交后 4 ms 分片预热', 'DeferredPreparation (setTimeout 0)'],
  },
  en: {
    entry: ['Initial affected set', 'WeaveTracker.requestedEntries'],
    flush: ['Drain pending tasks', 'WeaveTaskQueue.flush()'],
    require: ['Sync pull at read point', 'lookup → ensure → require()'],
    notify: ['Granular consumer check', 'notifyConsumers · compareGeometry'],
    cutoff: ['Channel unchanged: stop', 'channelChanged === false'],
    assemble: ['Ancestor & 32-item root blocks', 'collectWeaveRootBlocks'],
    deferred: ['Post-commit 4 ms warmup', 'DeferredPreparation (setTimeout 0)'],
  },
} as const;
