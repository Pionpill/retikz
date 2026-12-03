/**
 * 一条数据记录
 * @description 输入和变换结果共享的记录形状；属性可以嵌套，已解析字段存放规范值
 */
export type DataRecord = Record<string, unknown>;

/**
 * 外部数据集表
 * @description 数据集名 -> 行数组；data.reference 按名查此表
 */
export type ExternalDatasets = Record<string, Array<DataRecord>>;
