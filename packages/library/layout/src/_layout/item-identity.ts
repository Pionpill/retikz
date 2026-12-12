/**
 * 具备容器局部唯一有效键的布局项类型
 * @template TItem 包含可选 `key` 字段的原始布局项类型
 */
export type KeyedLayoutItem<
  TItem extends Readonly<{
    /** 作者显式指定的容器局部布局项键 */
    key?: string;
  }>,
> = Omit<TItem, 'key'> &
  Readonly<{
    /** 保留作者显式键或自动补全后保证容器内唯一的布局项键 */
    key: string;
  }>;

/**
 * 为缺失作者键的布局项补全确定且在容器内唯一的有效键
 * @description 已指定 `key` 的项保持原样；未指定时默认使用 `item:<索引>`，若与现有键冲突则依次追加递增数字后缀直到唯一
 * @template TItem 包含可选 `key` 字段的原始布局项类型
 * @param items 待补全有效键的原始布局项列表
 * @returns 与输入顺序一致、每项均带有唯一 `key` 的布局项数组
 */
export const createEffectiveLayoutItems = <TItem extends Readonly<{ key?: string }>>(
  items: ReadonlyArray<TItem>,
): Array<KeyedLayoutItem<TItem>> => {
  const usedKeys = new Set(items.flatMap(item => (item.key === undefined ? [] : [item.key])));

  return items.map((item, sourceIndex) => {
    if (item.key !== undefined) return item as KeyedLayoutItem<TItem>;

    const baseKey = `item:${sourceIndex}`;
    let effectiveKey = baseKey;
    let suffix = 1;

    while (usedKeys.has(effectiveKey)) {
      effectiveKey = `${baseKey}:${suffix}`;
      suffix += 1;
    }

    usedKeys.add(effectiveKey);

    return { ...item, key: effectiveKey };
  });
};
