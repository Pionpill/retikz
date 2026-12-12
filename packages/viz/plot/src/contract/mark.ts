import type { DataRecord } from '@retikz/data';

/** 下沉、位置调整与域留白共同消费的实例来源 */
export type InputMarkInstance = { kind: 'single' } | { kind: 'rows'; rows: Array<DataRecord> };

/** 单个几何目标的真实实例身份，独立实例没有数据行 */
export type MarkInstance = { kind: 'single' } | { kind: 'row'; row: DataRecord; transformedIndex: number };

/**
 * 将图元实例来源展开为稳定有序的实例列表
 * @param input 单例或多行数据实例来源
 * @returns 展开后的实例列表；输入为空行集时返回空数组
 */
export const markInstances = (input: InputMarkInstance): Array<MarkInstance> =>
  input.kind === 'single'
    ? [{ kind: 'single' }]
    : input.rows.map((row, transformedIndex) => ({ kind: 'row', row, transformedIndex }));

/**
 * 取得图元声明内稳定的实例键
 * @param instance 单个图元实例
 * @returns 独立实例返回 `'single'`，数据行实例返回变换后行索引的字符串形式
 */
export const markInstanceKey = (instance: MarkInstance): string =>
  instance.kind === 'single' ? 'single' : String(instance.transformedIndex);

/**
 * 区间图元摆放上下文，供图元下沉与定位器共用
 * @description 每个区间图元构造一次并逐行复用，统一提供分类子带划分与比例宽度累积区间
 */
export type IntervalContext = {
  /** 按坐标角色保存的分类带宽与子带划分上下文 */
  byRole: Partial<
    Record<
      string,
      {
        /** 当前角色的类别带宽 */
        bandwidth: number;
        /** 分组子带字段；配置 `band` 分组时存在，否则使用整条带宽 */
        group?: string;
        /** 分组取值到子带序号的映射，按数据首次出现顺序排列 */
        seriesRank: Map<string | number, number>;
        /** 单个子带宽度；无分组时等于 `bandwidth` */
        subWidth: number;
      }
    >
  >;
  /** 按坐标角色保存的比例宽度累积区间，供不等宽区间图元与定位器共用 */
  proportionalByRole?: Partial<Record<string, Map<DataRecord, [number, number]>>>;
};
