import type { output, input } from 'zod';

import type { CollectionIndexStyleSchema } from './schema';
import { CollectionIndexOptionsSchema } from './schema';

/** 规范化后的集合索引配置，已补齐位置与起始编号默认值；为 `false` 时表示关闭索引显示 */
export type CanonicalCollectionIndex = false | output<typeof CollectionIndexOptionsSchema>;

/**
 * 将集合索引输入与集合基础文字样式合并，并补齐摆放位置与自动编号的默认值
 * @description 传入 `undefined` 或 `false` 时关闭索引并返回 `false`；传入 `true` 时使用默认配置开启自动编号。
 * 索引自身的 `style` 优先于继承自集合的 `textColor` 与 `font`，其中 `font` 做逐字段浅合并
 * @param index 索引显示开关或结构化索引配置
 * @param style 集合基础文字样式中的颜色与字体配置，作为索引文本样式的继承基准
 * @returns 规范化后的索引配置，或表示不显示索引的 `false`
 */
export const resolveCollectionIndex = (
  index: boolean | input<typeof CollectionIndexOptionsSchema> | undefined,
  style: Pick<input<typeof CollectionIndexStyleSchema>, 'textColor' | 'font'> | undefined,
): CanonicalCollectionIndex => {
  if (index === undefined || index === false) return false;

  const options = index === true ? {} : index;
  return {
    position: options.position ?? CollectionIndexOptionsSchema.options[0].shape.position.parse(undefined),
    ...(options.labels === undefined
      ? { start: options.start ?? CollectionIndexOptionsSchema.options[0].shape.start.parse(undefined) }
      : { labels: options.labels }),
    style: {
      ...(style?.textColor === undefined ? {} : { textColor: style.textColor }),
      ...options.style,
      ...(style?.font === undefined && options.style?.font === undefined
        ? {}
        : { font: { ...style?.font, ...options.style?.font } }),
    },
  };
};
