import type { Lang } from '@/i18n';

export type TexLowerCacheI18n = Readonly<{
  request: readonly [string, string];
  lookup: readonly [string, string];
  cacheStore: readonly [string, string];
  convert: readonly [string, string];
  deterministic: readonly [string, string];
  transient: readonly [string, string];
  edgeHit: string;
  edgeMiss: string;
  edgeWrite: string;
  edgeCacheable: string;
  edgeThrow: string;
}>;

export const texLowerCacheI18n: Record<Lang, TexLowerCacheI18n> = {
  zh: {
    request: ['lowerTex() 请求', '[fontSize, display, tex]'],
    lookup: ['查询内存缓存', 'cache.get(key)'],
    cacheStore: ['返回缓存结果', '失败缓存仍回调 onDiagnostic'],
    convert: ['引擎排版 + SVG 转换', 'convert() → lowerMathJaxSvg()'],
    deterministic: ['成功 / 确定性失败', 'LoweredTex 或 merror / SVG 失败'],
    transient: ['瞬态失败（不缓存）', 'engine-error，下次可重试'],
    edgeHit: '命中',
    edgeMiss: '未命中',
    edgeWrite: '回写缓存',
    edgeCacheable: '可缓存',
    edgeThrow: '抛出异常',
  },
  en: {
    request: ['lowerTex() call', '[fontSize, display, tex]'],
    lookup: ['Cache lookup', 'cache.get(key)'],
    cacheStore: ['Return cached result', 'Cached failures fire onDiagnostic'],
    convert: ['Typeset + SVG lower', 'convert() → lowerMathJaxSvg()'],
    deterministic: ['Success / deterministic fail', 'LoweredTex or merror / SVG error'],
    transient: ['Transient fail (uncached)', 'engine-error; retried next call'],
    edgeHit: 'hit',
    edgeMiss: 'miss',
    edgeWrite: 'write',
    edgeCacheable: 'cacheable',
    edgeThrow: 'throws',
  },
};
