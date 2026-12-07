import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Weave 调度队列与依赖传播契约 Block 图的多语言文本 */
export const weaveScheduleI18n: Record<
  Lang,
  {
    queueDesc: string;
    bindDesc: string;
    bindBody: ReadonlyArray<FunctionBodyItem<never>>;
    depDesc: string;
    depBody: ReadonlyArray<FunctionBodyItem<never>>;
  }
> = {
  zh: {
    queueDesc: '按 (entry, phase) 去重、就绪拉起与环检测',
    bindDesc: '在名称读取点同步拉起未就绪生产者',
    bindBody: [
      { label: 'names.lookup', value: '按可见性查找命中作者或生成绑定' },
      { id: 'ws-b-req', label: 'ensure / require', value: '上游有待检变更时在当前栈先完成它' },
      { label: 'projectBinding', value: '跨闭合 Scope 补齐后置变换投影' },
    ],
    depDesc: '按实际读取粒度过滤无效传播',
    depBody: [
      { label: 'channelChanged', value: '按 position / anchor / boundary / layout 比较' },
      { label: 'isInteriorContribution', value: '具名 Scope 内部微移不唤醒父级包络' },
      { id: 'ws-d-req', label: 'notify(consumer)', value: '仅通道确实变化时把消费者压回队列' },
    ],
  },
  en: {
    queueDesc: 'Deduplicates (entry, phase), sync-pulls & detects cycles',
    bindDesc: 'Synchronously resolves unready producers on read',
    bindBody: [
      { label: 'names.lookup', value: 'Locate authored or generated binding by visibility' },
      { id: 'ws-b-req', label: 'ensure / require', value: 'Finish pending upstream producer on current stack' },
      { label: 'projectBinding', value: 'Apply post-transform projection across closed Scopes' },
    ],
    depDesc: 'Filters downstream propagation by read granularity',
    depBody: [
      { label: 'channelChanged', value: 'Compare by position / anchor / boundary / layout' },
      { label: 'isInteriorContribution', value: 'Interior move inside named Scope skips parent layout' },
      { id: 'ws-d-req', label: 'notify(consumer)', value: 'Enqueue consumer only when its channel changed' },
    ],
  },
};
