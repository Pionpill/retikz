import type { IRPlotChannel, IRPlotLabelEncoding } from '../schemas';

/**
 * 将字符串内容简写、单个标签对象或标签数组统一为保留声明顺序的标签列表
 * @template T 标签配置对象类型
 * @param source 字符串简写、单个标签配置、标签数组或 `undefined`
 * @returns 归一化后的标签对象列表；输入为 `undefined` 时返回空数组
 */
export const labelEntries = <T extends { text?: unknown }>(
  source: T | string | ReadonlyArray<T | string> | undefined,
): Array<T | { text: string }> => {
  if (source === undefined) return [];
  const entries = Array.isArray(source) ? source : [source];
  return entries.map(entry => (typeof entry === 'string' ? { text: entry } : entry));
};

/**
 * 展开标签编码中除 `text` 外的字体叶子与视觉通道绑定
 * @param label 单个标签的详细字段编码对象
 * @returns 由 `[目标通道名, 通道绑定]` 组成的列表，其中字体子字段以 `font.<leaf>` 表示
 */
export const labelEncodingBindings = (label: IRPlotLabelEncoding): Array<[string, IRPlotChannel]> => {
  const bindings: Array<[string, IRPlotChannel]> = [];
  for (const [target, binding] of Object.entries<IRPlotLabelEncoding[string] | undefined>(label)) {
    if (binding === undefined || target === 'text') continue;
    if (target === 'font') {
      for (const [leaf, field] of Object.entries<IRPlotChannel | undefined>(label.font ?? {})) {
        if (field !== undefined) bindings.push([`font.${leaf}`, field]);
      }
    } else bindings.push([target, binding as IRPlotChannel]);
  }
  return bindings;
};
