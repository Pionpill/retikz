import type { Lang } from '@/i18n';

export type ScopeResolveFlowCopy = {
  srcParent: readonly [string, string];
  srcShapeReg: readonly [string, string];
  srcDistance: readonly [string, string];
  srcClipReg: readonly [string, string];
  inherit: readonly [string, string];
  envelope: readonly [string, string];
  transforms: readonly [string, string];
  clipNs: readonly [string, string];
};

export const scopeResolveFlowI18n: Record<Lang, ScopeResolveFlowCopy> = {
  zh: {
    srcParent: ['父级继承与主题表', 'parent · themeRegistry'],
    srcShapeReg: ['形状注册表', 'shapeRegistry'],
    srcDistance: ['定位缺省距离', 'nodeDistance · position'],
    srcClipReg: ['裁剪注册表', 'clipRegistry'],
    inherit: ['继承合并与复用', '无变化返回 parent 原引用'],
    envelope: ['包络能力绑定', 'circle → equal ellipse'],
    transforms: ['变换步骤补全', 'pivot · y=x · 位置平移'],
    clipNs: ['裁剪与命名边界', 'clip · id · localNamespace'],
  },
  en: {
    srcParent: ['Parent & themes', 'parent · themeRegistry'],
    srcShapeReg: ['Shape registry', 'shapeRegistry'],
    srcDistance: ['Position defaults', 'nodeDistance · position'],
    srcClipReg: ['Clip registry', 'clipRegistry'],
    inherit: ['Inherit & reuse', 'Keep parent ref if unchanged'],
    envelope: ['Bind envelope', 'circle → equal ellipse'],
    transforms: ['Normalize transforms', 'pivot · y=x · pos translate'],
    clipNs: ['Clip & namespace', 'clip · id · localNamespace'],
  },
};
