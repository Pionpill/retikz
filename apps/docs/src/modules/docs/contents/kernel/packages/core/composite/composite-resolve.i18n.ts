import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Composite 绑定与声明解析 Block 流程图的多语言文本 */
export const compositeResolveI18n: Record<
  Lang,
  {
    irDesc: string;
    regDesc: string;
    rcDesc: string;
    rcBody: ReadonlyArray<FunctionBodyItem<never>>;
    outDesc: string;
  }
> = {
  zh: {
    irDesc: '两级路由键加可序列化 JSON 载荷',
    regDesc: '按 namespace → type 索引的定义注册表',
    rcDesc: '跳过样式继承，纯查表绑定并校验领域载荷',
    rcBody: [
      { label: 'bindComposite', value: '按 namespace / type 查表，未命中返回 unregistered' },
      { label: 'parseProviderPayload', value: '经 definition.schema 解析载荷，失败转可恢复探测错' },
      '透传 compile 与可选 artifactSchema 组装 CompositeResolution',
    ],
    outDesc: '绑定定义并完成 Schema 校验的解析产物',
  },
  en: {
    irDesc: 'Two-level routing key + JSON payload',
    regDesc: 'Definition registry keyed by namespace → type',
    rcDesc: 'Skip style inheritance; lookup & parse domain IR',
    rcBody: [
      { label: 'bindComposite', value: 'Lookup namespace/type; return unregistered on miss' },
      { label: 'parseProviderPayload', value: 'Parse via definition.schema; failures stay recoverable' },
      'Attach compile & optional artifactSchema into CompositeResolution',
    ],
    outDesc: 'Bound definition with schema-validated payload',
  },
};
