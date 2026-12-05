import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Scope 声明解析 Block 流程图的多语言文本 */
export const scopeResolveI18n: Record<
  Lang,
  {
    irDesc: string;
    ctxDesc: string;
    rsDesc: string;
    rsBody: ReadonlyArray<FunctionBodyItem<never>>;
    inhDesc: string;
    inhBody: ReadonlyArray<string>;
    outDesc: string;
  }
> = {
  zh: {
    irDesc: '剔除 children 后的作用域声明',
    ctxDesc: '父级继承环境与能力注册表',
    rsDesc: '进入子树前冻结继承、包络与变换意图',
    rsBody: [
      { id: 'rs-inh', label: 'resolveScopeInheritance', value: '合并父 defaults/theme；无变化零分配复用' },
      { label: 'resolveNodeShape', value: '绑定包络形状（circle → equal ellipse）' },
      { label: 'normalizeTransforms', value: '补齐 pivot、y=x 及位置平移默认参数' },
      { label: 'resolveClip', value: '查 clipRegistry 解析可选裁剪并装配结果' },
    ],
    inhDesc: '引用相等快路径避免下游缓存失效',
    inhBody: [
      'resolveScopeDefaults(scope.defaults, parent)',
      'resolveTheme(parent.theme, scope.theme)',
      '均未变化时直接返回 parent 原引用',
    ],
    outDesc: '不含 children 的规范化作用域配置',
  },
  en: {
    irDesc: 'Child-free scope input declaration',
    ctxDesc: 'Parent inheritance & capability registries',
    rsDesc: 'Freeze inheritance, envelope & transform intent',
    rsBody: [
      { id: 'rs-inh', label: 'resolveScopeInheritance', value: 'Merge parent defaults/theme; reuse ref if unchanged' },
      { label: 'resolveNodeShape', value: 'Bind envelope shape (circle → equal ellipse)' },
      { label: 'normalizeTransforms', value: 'Fill pivot, y=x & position-translate defaults' },
      { label: 'resolveClip', value: 'Lookup clipRegistry & assemble CanonicalScope' },
    ],
    inhDesc: 'Reference-equality fast path for downstream caches',
    inhBody: [
      'resolveScopeDefaults(scope.defaults, parent)',
      'resolveTheme(parent.theme, scope.theme)',
      'Return original parent ref if both unchanged',
    ],
    outDesc: 'Child-free normalized scope config',
  },
};
