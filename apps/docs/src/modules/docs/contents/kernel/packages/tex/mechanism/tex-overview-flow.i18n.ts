import type { Lang } from '@/i18n';

export type TexOverviewFlowI18n = Readonly<{
  coreGroup: string;
  texGroup: string;
  parse: readonly [string, string];
  segment: readonly [string, string];
  emit: readonly [string, string];
  lower: readonly [string, string];
  engine: readonly [string, string];
  svgLower: readonly [string, string];
  edgeCall: string;
  edgeReturn: string;
}>;

export const texOverviewFlowI18n: Record<Lang, TexOverviewFlowI18n> = {
  zh: {
    coreGroup: '@retikz/core（文本解析、校验与图元输出）',
    texGroup: '@retikz/tex（缓存、引擎调用与 SVG 字形降解）',
    parse: ['parseInlineSegments()', '门控识别 $...$ / $$...$$'],
    segment: ['lowerTexSegment()', '注入检查与同步调用'],
    emit: ['snapshot & emitTexPrimitive()', '快照校验、基线平移与涂装物化'],
    lower: ['createLowerTex()', '按字号/模式/源码缓存'],
    engine: ['engine.convert()', 'MathJax 输出内联 SVG'],
    svgLower: ['lowerMathJaxSvg()', '解析路径、矩阵与度量'],
    edgeCall: 'lowerTex(content, { fontSize })',
    edgeReturn: 'LoweredTex | null',
  },
  en: {
    coreGroup: '@retikz/core (text parsing, validation & primitive emission)',
    texGroup: '@retikz/tex (caching, engine invocation & SVG glyph lowering)',
    parse: ['parseInlineSegments()', 'Gated $...$ / $$...$$ parsing'],
    segment: ['lowerTexSegment()', 'Injection check & sync call'],
    emit: ['snapshot & emitTexPrimitive()', 'Snapshot guard, baseline & paint'],
    lower: ['createLowerTex()', 'Cache by size, mode & source'],
    engine: ['engine.convert()', 'MathJax inline SVG output'],
    svgLower: ['lowerMathJaxSvg()', 'Parse paths, matrices & metrics'],
    edgeCall: 'lowerTex(content, { fontSize })',
    edgeReturn: 'LoweredTex | null',
  },
};
