/**
 * 单条数据记录
 * @description 输入行与变换输出行共用该结构；原始记录允许嵌套对象，归一化后的字段会以规范值挂在顶层逻辑字段名下
 */
export type DataRecord = Record<string, unknown>;

/**
 * 具名外部数据集映射表
 * @description 键为数据集名称，值为对应的数据行数组；供 `IRDataReference.reference` 按名称查找
 */
export type ExternalDatasets = Record<string, Array<DataRecord>>;
