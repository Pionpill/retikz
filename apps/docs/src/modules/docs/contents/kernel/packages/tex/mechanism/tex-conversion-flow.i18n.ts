import type { Lang } from '@/i18n';

export type TexConversionFlowI18n = Readonly<{
  xml: readonly [string, string];
  traverse: readonly [string, string];
  geometry: readonly [string, string];
  output: readonly [string, string];
  defs: readonly [string, string];
  paint: readonly [string, string];
}>;

export const texConversionFlowI18n: Record<Lang, TexConversionFlowI18n> = {
  zh: {
    xml: ['parseXml & viewBox', '校核正数 viewBox 与 fontScale'],
    traverse: ['lowerSvgNode()', '节点白名单与单节点透明度检查'],
    geometry: ['变换与路径解析', '仿射矩阵、相似描边与 path d'],
    output: ['LoweredTex', '归零路径 + width / height / depth'],
    defs: ['indexPathDefinitions()', '预索引 defs > path 供 <use> 展开'],
    paint: ['resolvePaintContext()', 'HOST_COLOR 哨兵与涂装三态'],
  },
  en: {
    xml: ['parseXml & viewBox', 'Validate viewBox & fontScale'],
    traverse: ['lowerSvgNode()', 'Allowlist & single-node opacity'],
    geometry: ['Transform & Path', 'Affine, similarity & path d'],
    output: ['LoweredTex', 'Paths + width / height / depth'],
    defs: ['indexPathDefinitions()', 'Index defs > path for <use>'],
    paint: ['resolvePaintContext()', 'HOST_COLOR & 3-state paint'],
  },
};
