import type { Lang } from '@/i18n';

export type CompositeContextFlowCopy = {
  key: readonly [string, string];
  provide: readonly [string, string];
  lineage: readonly [string, string];
  branchGroup: string;
  enter: readonly [string, string];
  passthrough: readonly [string, string];
  isolated: readonly [string, string];
  read: readonly [string, string];
  cache: readonly [string, string];
};

export const compositeContextFlowI18n: Record<Lang, CompositeContextFlowCopy> = {
  zh: {
    key: ['createCompositeContextKey', '外部建键 · 实例身份匹配'],
    provide: ['context.provideContext', '挂载局部 provided 映射'],
    lineage: ['共享 placement 血统', '多候选可测 · 仅放一次'],
    branchGroup: '沿编译分支传播环境链',
    enter: ['enterContext 链式入栈', '新建节点指向 parent 环境'],
    passthrough: ['Scope 与中间组件透传', '不截断 · 无需手动转发'],
    isolated: ['未提供分支保持原环境', '同级兄弟与页脚不可见'],
    read: ['context.readContext', '沿链查找最近绑定 · 可遮蔽'],
    cache: ['observe + Object.is 核验', '测量缓存与重放按读值复用'],
  },
  en: {
    key: ['createCompositeContextKey', 'External key · identity-matched'],
    provide: ['context.provideContext', 'Attach local provided map'],
    lineage: ['Shared placement lineage', 'Probe many · place once'],
    branchGroup: 'Propagate chain along branch',
    enter: ['enterContext chain push', 'New node links parent env'],
    passthrough: ['Scopes & wrappers pass through', 'Unbroken · no forwarding'],
    isolated: ['Unbound branches keep outer env', 'Siblings stay isolated'],
    read: ['context.readContext', 'Walk chain for nearest · shadows'],
    cache: ['observe + Object.is check', 'Probe cache & replay verify reads'],
  },
};
