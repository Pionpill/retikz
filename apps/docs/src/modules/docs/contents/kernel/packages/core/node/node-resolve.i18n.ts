import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Node 声明解析 Block 流程图的多语言文本 */
export const nodeResolveI18n: Record<
  Lang,
  {
    irDesc: string;
    ctxDesc: string;
    rnDesc: string;
    rnBody: ReadonlyArray<FunctionBodyItem<never>>;
    shapeDesc: string;
    shapeBody: ReadonlyArray<string>;
    canonDesc: string;
  }
> = {
  zh: {
    irDesc: '稀疏节点声明',
    ctxDesc: '作用域默认值与能力注册表',
    rnDesc: '补全默认值、折入缩放并绑定形状与连接面',
    rnBody: [
      { label: 'mergeNodeStyle / expandNodeLabels', value: '合并默认、展开标签并推导对比色' },
      { label: 'expandNodeFields', value: '展开四边间距与尺寸，校验 width ≥ min' },
      { id: 'rn-shape', label: 'resolveNodeShape / Boundary', value: '绑定形状与连接面（省略沿用 shape）' },
      { label: 'resolvePaint / resolveNodeContent', value: '解析 fill / stroke 资源与正文标签内容' },
      '将双轴 scale 折入 padding / margin / minimumSize / width',
      { label: 'resolvePosition / resolveAnimations', value: '收口定位与动画并拼装 CanonicalNode' },
    ],
    shapeDesc: '查表校验并按 scale 缩放；resolveNodeBoundary 为类似双表回退逻辑',
    shapeBody: [
      '展开形状预设，缺省走 rectangle',
      '查 shapeRegistry 并校验 paramsSchema',
      '优先 def.scaleParams，否则数值叶子乘 √(scaleX·scaleY)',
    ],
    canonDesc: '尺寸已折入缩放的规范化节点',
  },
  en: {
    irDesc: 'Sparse node IR',
    ctxDesc: 'Scope defaults & provider registries',
    rnDesc: 'Normalize defaults, fold scale & bind capabilities',
    rnBody: [
      { label: 'mergeNodeStyle / expandNodeLabels', value: 'Merge defaults, expand labels & contrast' },
      { label: 'expandNodeFields', value: 'Expand insets & minimumSize; assert width ≥ min' },
      { id: 'rn-shape', label: 'resolveNodeShape / Boundary', value: 'Bind shape & boundary (omitted reuses shape)' },
      { label: 'resolvePaint / resolveNodeContent', value: 'Resolve fill / stroke paints & text content' },
      'Fold axis scale into padding / margin / minimumSize / width',
      { label: 'resolvePosition / resolveAnimations', value: 'Normalize position & animations into CanonicalNode' },
    ],
    shapeDesc: 'Registry lookup & param scaling; resolveNodeBoundary follows a similar fallback lookup',
    shapeBody: [
      'Expand shape presets (default rectangle)',
      'Lookup shapeRegistry & validate paramsSchema',
      'Prefer def.scaleParams, else scale numeric leaves by √(scaleX·scaleY)',
    ],
    canonDesc: 'Normalized node with folded scale',
  },
};
