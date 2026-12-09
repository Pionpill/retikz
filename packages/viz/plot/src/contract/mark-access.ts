import type { IRPlotChannel, IRPlotMark } from '../schemas';

/** 读取内置视觉目标的编码，透明度因子使用其声明成员 */
export const markChannelEncoding = (mark: IRPlotMark, target: string): IRPlotChannel | undefined => {
  const encodings = mark.encodings as
    | (Record<string, IRPlotChannel | undefined> & {
        opacity?: { overall?: IRPlotChannel; fill?: IRPlotChannel; stroke?: IRPlotChannel };
      })
    | undefined;
  if (target === 'opacity') return encodings?.opacity?.overall;
  if (target === 'fillOpacity') return encodings?.opacity?.fill;
  if (target === 'strokeOpacity') return encodings?.opacity?.stroke;
  return encodings?.[target];
};

/** 读取未被同目标编码覆盖的固定属性 */
export const markProperty = <T>(mark: IRPlotMark, target: string): T | undefined => {
  if (markChannelEncoding(mark, target) !== undefined) return undefined;
  const properties: Record<string, unknown> | undefined = mark.properties;
  const opacity = properties?.opacity as number | { overall?: number; fill?: number; stroke?: number } | undefined;
  if (target === 'opacity') return (typeof opacity === 'number' ? opacity : opacity?.overall) as T | undefined;
  if (target === 'fillOpacity') return (typeof opacity === 'number' ? undefined : opacity?.fill) as T | undefined;
  if (target === 'strokeOpacity') return (typeof opacity === 'number' ? undefined : opacity?.stroke) as T | undefined;
  return properties?.[target === 'align' ? 'textAlign' : target] as T | undefined;
};

/** 排除被字段编码覆盖的固定外观；结构目标保持原样，透明度按独立因子处理 */
export const unencodedMarkProperties = <T extends IRPlotMark>(mark: T): T['properties'] => {
  if (mark.properties === undefined) return undefined;
  const properties: Record<string, unknown> = { ...mark.properties };
  for (const [target, binding] of Object.entries(mark.encodings ?? {})) {
    if (target === 'anchorId' || target === 'label') continue;
    if (typeof binding === 'string' || (binding !== null && typeof binding === 'object' && 'field' in binding))
      delete properties[target];
  }
  if (properties.opacity !== undefined) {
    const opacity = Object.fromEntries(
      (['overall', 'fill', 'stroke'] as const).flatMap((factor, index) => {
        const value = markProperty<number>(mark, ['opacity', 'fillOpacity', 'strokeOpacity'][index]);
        return value === undefined ? [] : [[factor, value]];
      }),
    );
    if (Object.keys(opacity).length === 0) delete properties.opacity;
    else properties.opacity = opacity;
  }
  return properties;
};
