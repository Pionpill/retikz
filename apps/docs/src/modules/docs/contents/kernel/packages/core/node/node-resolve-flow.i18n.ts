import type { Lang } from '@/i18n';

export type NodeResolveFlowCopy = {
  srcTheme: readonly [string, string];
  srcDefaults: readonly [string, string];
  srcRegistries: readonly [string, string];
  srcResources: readonly [string, string];
  styleColor: readonly [string, string];
  expandCheck: readonly [string, string];
  bindCapability: readonly [string, string];
  paintContent: readonly [string, string];
  scaleFinalize: readonly [string, string];
};

export const nodeResolveFlowI18n: Record<Lang, NodeResolveFlowCopy> = {
  zh: {
    srcTheme: ['Scope 与主题', 'scopeDefaults · mode'],
    srcDefaults: ['静态缺省规则', 'padding: 8 · margin: 0'],
    srcRegistries: ['能力注册表', 'shape / boundaryRegistry'],
    srcResources: ['资源与排版配置', 'patternRegistry · 字号'],
    styleColor: ['样式与对比色', '合并默认 · 推导文字色'],
    expandCheck: ['字段展开与校验', '展开间距 · 校验宽下限'],
    bindCapability: ['能力绑定', 'shape → boundary 回退'],
    paintContent: ['资源与内容', '解析 paint · 正文 · 标签'],
    scaleFinalize: ['缩放折入与收口', '双轴 scale · 定位动画'],
  },
  en: {
    srcTheme: ['Scope & Theme', 'scopeDefaults · mode'],
    srcDefaults: ['Static defaults', 'padding: 8 · margin: 0'],
    srcRegistries: ['Registries', 'shape / boundaryRegistry'],
    srcResources: ['Paint & text ctx', 'patternRegistry · font'],
    styleColor: ['Style & contrast', 'Merge · contrast text'],
    expandCheck: ['Expand & check', 'Insets · width ≥ min'],
    bindCapability: ['Bind capabilities', 'shape → boundary fallback'],
    paintContent: ['Paint & content', 'Resolve paint · text'],
    scaleFinalize: ['Fold scale', 'Axis scale · pos · anim'],
  },
};
