import type { TextMeasurer, TextMetrics } from '@retikz/core';
import { guardProviderOutput } from '@retikz/core';

const snapshotMetrics = (measured: TextMetrics): TextMetrics => {
  const { width, height, ascent, descent } = measured;
  return {
    width,
    height,
    ...(ascent === undefined ? {} : { ascent }),
    ...(descent === undefined ? {} : { descent }),
  };
};

/** 为一次编译执行缓存文字度量，子树及试算共享，下一次执行重新创建 */
export const createCachedTextMeasurer = (measureText: TextMeasurer): TextMeasurer => {
  const measurements = new Map<string, TextMetrics>();

  return (text, font, disableCache = false) => {
    if (disableCache) return measureText(text, font, true);

    const { size, family, weight, style } = font;
    const key = `${size}\0${family ?? ''}\0${weight ?? ''}\0${style ?? ''}\0${text}`;
    let metrics = measurements.get(key);
    if (metrics === undefined) {
      const measured = measureText(text, font, false);
      metrics = guardProviderOutput('TextMeasurer', () => snapshotMetrics(measured));
      measurements.set(key, metrics);
    }

    return metrics;
  };
};
