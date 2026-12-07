import type { Lang } from '@/i18n';

type Pair = readonly [string, string];

type VanillaPipelineI18n = Readonly<{
  inputScene: Pair;
  irScene: Pair;
  compiledScene: Pair;
  normalize: Pair;
  embedAdapter: Pair;
  runtime: Pair;
  ssr: Pair;
  domView: Pair;
  edgeSkipNormalize: string;
  edgeSkipCompile: string;
}>;

export const vanillaPipelineI18n: Record<Lang, VanillaPipelineI18n> = {
  zh: {
    inputScene: ['InputScene', '作者输入与简写'],
    irScene: ['Core IRScene', 'JSON 持久化契约'],
    compiledScene: ['Scene', '已编译渲染无关场景'],
    normalize: ['normalizeScene()', '单遍归一为 Core IR'],
    embedAdapter: ['InputEmbedAdapter', '同步下沉 Tier 2 贡献'],
    runtime: ['SceneRuntime', '绑定依赖、协调编译与发布'],
    ssr: ['renderToSvg()', 'SSR / 构建期 SVG'],
    domView: ['SceneView（/dom）', '浏览器 SVG / Canvas'],
    edgeSkipNormalize: '跳过归一',
    edgeSkipCompile: '直接渲染',
  },
  en: {
    inputScene: ['InputScene', 'Authoring input & sugar'],
    irScene: ['Core IRScene', 'JSON persistent contract'],
    compiledScene: ['Scene', 'Precompiled scene'],
    normalize: ['normalizeScene()', 'Single-pass to Core IR'],
    embedAdapter: ['InputEmbedAdapter', 'Sync Tier 2 lowering'],
    runtime: ['SceneRuntime', 'Bind, reconcile & publish'],
    ssr: ['renderToSvg()', 'SSR / build-time SVG'],
    domView: ['SceneView (/dom)', 'Browser SVG / Canvas'],
    edgeSkipNormalize: 'Skip normalize',
    edgeSkipCompile: 'Render directly',
  },
};
