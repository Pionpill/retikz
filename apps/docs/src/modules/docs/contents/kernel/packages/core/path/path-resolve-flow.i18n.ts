import type { Lang } from '@/i18n';

export type PathResolveFlowCopy = {
  srcTheme: readonly [string, string];
  srcPathReg: readonly [string, string];
  srcPaint: readonly [string, string];
  srcDecorReg: readonly [string, string];
  stylePolicy: readonly [string, string];
  bindDef: readonly [string, string];
  canonPaint: readonly [string, string];
  bindDecor: readonly [string, string];
};

export const pathResolveFlowI18n: Record<Lang, PathResolveFlowCopy> = {
  zh: {
    srcTheme: ['Scope 与主题', 'scopeDefaults · mode'],
    srcPathReg: ['路径注册表', 'pathRegistry · schema'],
    srcPaint: ['资源与排版配置', 'patternRegistry · 字号'],
    srcDecorReg: ['装饰注册表', 'arrow / markRegistry'],
    stylePolicy: ['样式色与策略断言', '混色 · 重叠与断线护栏'],
    bindDef: ['定义绑定与快慢路径', '内置直用 · 自定义补解色'],
    canonPaint: ['规范化与资源解析', '步骤 · fill / stroke Paint'],
    bindDecor: ['按需绑定装饰', '仅内置 stroke 绑箭头标记'],
  },
  en: {
    srcTheme: ['Scope & Theme', 'scopeDefaults · mode'],
    srcPathReg: ['Path registry', 'pathRegistry · schema'],
    srcPaint: ['Paint & text ctx', 'patternRegistry · font'],
    srcDecorReg: ['Decor registries', 'arrow / markRegistry'],
    stylePolicy: ['Colors & policy check', 'Mix · overlap & interrupt'],
    bindDef: ['Bind path definition', 'Builtin fast · custom re-mix'],
    canonPaint: ['Canonicalize & paint', 'Steps · fill / stroke Paint'],
    bindDecor: ['Lazy decor binding', 'Builtin stroke binds arrows'],
  },
};
