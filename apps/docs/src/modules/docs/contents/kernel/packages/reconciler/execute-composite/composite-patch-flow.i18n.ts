import type { Lang } from '@/i18n';

/** patches 顺序修补与依赖检查流程图的双语文本 */
export const compositePatchFlowI18n = {
  zh: {
    guard: ['校验 ctx.canPatch', '存在独占已提交基线 · 互斥 children'],
    applyGroup: 'declarations.patch 顺序执行',
    locate: ['按 key / id 定位目标', '校验作者归属与防环边界'],
    mutate: ['按序应用修补操作', 'replace · remove · insert · move'],
    abort: ['任一操作校验失败', '整批中止 · 不提交基线'],
    abortLabel: '失败',
    recheck: ['进入常规编译与依赖检查', '未提及子项仍响应引用与样式变化'],
  },
  en: {
    guard: ['Check ctx.canPatch', 'Exclusive baseline · mutually exclusive'],
    applyGroup: 'declarations.patch Sequential Apply',
    locate: ['Locate Target by key / id', 'Check author ownership & cycle guard'],
    mutate: ['Apply Operations in Order', 'replace · remove · insert · move'],
    abort: ['Any Validation Fails', 'Abort whole batch · keep baseline'],
    abortLabel: 'Error',
    recheck: ['Run Normal Compile & Dep Checks', 'Untouched items still react to changes'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
