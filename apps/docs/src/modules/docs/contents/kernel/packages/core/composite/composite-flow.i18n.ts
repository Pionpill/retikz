import type { Lang } from '@/i18n';

export const compositeFlowI18n = {
  zh: {
    ir: ['IRComposite', '两级键 + JSON 载荷'],
    registry: ['CompositeRegistry', 'namespace → type 两级注册表'],
    groupCaption: 'Core 纯解析',
    bind: ['bindComposite', '按 namespace/type 查表'],
    resolve: ['resolveComposite', '经 definition.schema 校验'],
    resolution: ['CompositeResolution', '绑定定义 + 解析后载荷'],
    ctx: ['CompositeCompileContext', 'Reconciler 注入 · 试算与绑定'],
    compile: ['definition.compile', '消费提案 · 试算 · 返回产出'],
    result: ['CompositeEvaluationResult', 'children / patches / contribution'],
  },
  en: {
    ir: ['IRComposite', 'Keys + JSON payload'],
    registry: ['CompositeRegistry', 'namespace → type registry'],
    groupCaption: 'Core resolution',
    bind: ['bindComposite', 'Lookup namespace/type'],
    resolve: ['resolveComposite', 'Validate via schema'],
    resolution: ['CompositeResolution', 'Bound def + parsed IR'],
    ctx: ['CompositeCompileContext', 'Reconciler host · probe & bind'],
    compile: ['definition.compile', 'Inspect · probe · emit'],
    result: ['CompositeEvaluationResult', 'children / patches / contribution'],
  },
} as const satisfies Record<
  Lang,
  {
    ir: readonly [string, string];
    registry: readonly [string, string];
    groupCaption: string;
    bind: readonly [string, string];
    resolve: readonly [string, string];
    resolution: readonly [string, string];
    ctx: readonly [string, string];
    compile: readonly [string, string];
    result: readonly [string, string];
  }
>;
