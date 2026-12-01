/** Composite 首屏和更新共用的规模；万级只缩短耗时阶段，不跳过独立分配采样 */
export const compositeScales = [
  { count: 100, shortLatencySampling: false },
  { count: 1000, shortLatencySampling: false },
  { count: 10_000, shortLatencySampling: true },
] as const;
