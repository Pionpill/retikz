/** 独立持有递增序号的 ID 分配器 */
export type IdAllocator = Readonly<{
  /** 返回下一个递增 ID，不回收已分配编号 */
  next: () => string;
}>;

/**
 * 创建使用固定前缀的实例级 ID 分配器
 * @description 每个实例独立从 0 开始递增，不使用全局状态；需要跨实例唯一时应传入互不重叠的前缀
 * @param prefix ID 前缀，其后自动拼接连字符；空前缀生成 `-0`、`-1` 等 ID
 * @returns 独立的只读 ID 分配器实例
 */
export const createIdAllocator = (prefix: string): IdAllocator => {
  let nextId = 0;
  return Object.freeze({ next: () => `${prefix}-${nextId++}` });
};
