import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Path 声明解析 Block 流程图的多语言文本 */
export const pathResolveI18n: Record<
  Lang,
  {
    irDesc: string;
    ctxDesc: string;
    rpDesc: string;
    rpBody: ReadonlyArray<FunctionBodyItem<never>>;
    defDesc: string;
    defBody: ReadonlyArray<string>;
    outDesc: string;
  }
> = {
  zh: {
    irDesc: '路径步骤、装饰与样式声明',
    ctxDesc: '作用域默认值与各类能力注册表',
    rpDesc: '策略校验、定义绑定与按需装饰解析',
    rpBody: [
      { label: 'mergePathStyle / resolveColors', value: '合并默认并解析主体、箭头与标签颜色' },
      { label: 'assertEndpointOverlap / Interrupt', value: '校验重叠与断线策略（无填充内置描边跳过）' },
      { id: 'rp-def', label: 'resolvePathDefinition', value: '绑定定义；自定义 schema 改写后补解色' },
      { label: 'canonicalizePath / resolvePaint', value: '规范步骤数组并解析 fill / stroke 资源' },
      { label: 'resolveStrokePathProviders', value: '仅内置 stroke 立即绑定箭头与标记定义' },
    ],
    defDesc: '查 pathRegistry 并校验定义自带 schema',
    defBody: [
      '省略 kind 默认走 builtin stroke',
      '查 pathRegistry，缺省直接抛 Resolve 错误',
      '经 definition.schema 校验并产出规范载荷',
    ],
    outDesc: '待目标绑定的路径解析结果',
  },
  en: {
    irDesc: 'Steps, decorations & style input',
    ctxDesc: 'Scope defaults & provider registries',
    rpDesc: 'Policy checks, definition binding & lazy decors',
    rpBody: [
      { label: 'mergePathStyle / resolveColors', value: 'Merge defaults; resolve body, arrow & label colors' },
      { label: 'assertEndpointOverlap / Interrupt', value: 'Check overlap & interrupt policy (fast path on stroke)' },
      {
        id: 'rp-def',
        label: 'resolvePathDefinition',
        value: 'Bind provider; re-mix colors if custom schema transforms',
      },
      { label: 'canonicalizePath / resolvePaint', value: 'Normalize steps & resolve fill / stroke paints' },
      { label: 'resolveStrokePathProviders', value: 'Only builtin stroke binds arrows & marks upfront' },
    ],
    defDesc: 'Lookup pathRegistry & parse definition schema',
    defBody: [
      'Default omitted kind to builtin stroke',
      'Lookup pathRegistry; throw Resolve if missing',
      'Validate payload through definition.schema',
    ],
    outDesc: 'Resolved path ready for target binding',
  },
};
