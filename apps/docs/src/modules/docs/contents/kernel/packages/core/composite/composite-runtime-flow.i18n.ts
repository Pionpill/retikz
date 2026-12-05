import type { Lang } from '@/i18n';

export type CompositeRuntimeFlowCopy = {
  entry: readonly [string, string];
  attach: readonly [string, string];
  read: readonly [string, string];
  forwardGroup: string;
  select: readonly [string, string];
  transfer: readonly [string, string];
  bind: readonly [string, string];
  derivedScope: readonly [string, string];
  output: readonly [string, string];
};

export const compositeRuntimeFlowI18n: Record<Lang, CompositeRuntimeFlowCopy> = {
  zh: {
    entry: ['IRScene + 运行时值', '函数 · 数据集等非 JSON 对象'],
    attach: ['createCompositeInputBindings', '按路径与 IR 分离绑定'],
    read: ['context.runtimeInput', '回调内读取当前组件值'],
    forwardGroup: '显式转交或附加子图绑定',
    select: ['selectSourceChild(path)', '选中作者子树原样转交'],
    transfer: ['transferChild(child, slots)', '按 { from, to } 重映射槽位'],
    bind: ['bindChild(child, bindings)', '为新生成子项附加绑定'],
    derivedScope: ['withTheme / withScope 派生', '试算生效 · 输出须配 createScope'],
    output: ['子项试算与输出', '未映射槽位不隐式继承'],
  },
  en: {
    entry: ['IRScene + runtime values', 'Functions & datasets outside JSON'],
    attach: ['createCompositeInputBindings', 'Bind by path outside IR'],
    read: ['context.runtimeInput', 'Read bound value in compile'],
    forwardGroup: 'Forward or attach child bindings',
    select: ['selectSourceChild(path)', 'Forward authored subtree intact'],
    transfer: ['transferChild(child, slots)', 'Remap slots via { from, to }'],
    bind: ['bindChild(child, bindings)', 'Attach fresh bindings to child'],
    derivedScope: ['withTheme / withScope', 'For probes · match with createScope'],
    output: ['Probed & emitted children', 'Unmapped slots do not inherit'],
  },
};
