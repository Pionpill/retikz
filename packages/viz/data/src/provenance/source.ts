import type { DataRecord } from '../shared';

/**
 * 行级来源下标的 Symbol 键
 * @description 数据进入变换流程时可写入 `row[SOURCE_INDEX] = i`；Symbol 键不会出现在 `JSON.stringify` 或字符串字段路径读取中
 */
export const SOURCE_INDEX = Symbol('retikz.data.sourceIndex');

/**
 * 读取单行数据的来源下标
 * @param row 待读取来源的数据行
 * @returns 零基来源下标；未打标记时返回 `undefined`
 */
export const readSourceIndex = (row: DataRecord): number | undefined => {
  const value: unknown = Reflect.get(row, SOURCE_INDEX);
  return typeof value === 'number' ? value : undefined;
};

/**
 * 组级来源下标集合的 Symbol 键
 * @description 聚合、分箱等改变行数的变换可写入 `row[SOURCE_INDICES] = [...]`，记录该输出行对应的一组原始行下标
 */
export const SOURCE_INDICES = Symbol('retikz.data.sourceIndices');

/**
 * 浅拷贝数据行并移除原有的单行与组级来源标记
 * @description 当某批数据行要作为新数据源重新绑定时调用，避免携带旧数据源的来源下标
 * @param row 原始数据行
 * @returns 去除 `SOURCE_INDEX` 与 `SOURCE_INDICES` 后的新行对象
 */
export const copyRowWithoutSourceIndices = (row: DataRecord): DataRecord => {
  const copy = { ...row };
  Reflect.deleteProperty(copy, SOURCE_INDEX);
  Reflect.deleteProperty(copy, SOURCE_INDICES);
  return copy;
};

/**
 * 读取单行数据的组级来源下标列表
 * @param row 待读取来源的数据行（如分箱或汇总输出行）
 * @returns 挂在行上的来源下标数组引用；不存在时返回 `undefined`
 */
export const readSourceIndices = (row: DataRecord): Array<number> | undefined => {
  const value: unknown = Reflect.get(row, SOURCE_INDICES);
  return Array.isArray(value) && value.every((v): v is number => typeof v === 'number') ? value : undefined;
};

/** 取一组行的源行索引集合；仅源行已 tagSourceIndex 时非空 */
export const readSourceIndicesOf = (rows: Array<DataRecord>): Array<number> => {
  const out: Array<number> = [];

  for (const row of rows) {
    const group = readSourceIndices(row);
    if (group !== undefined) {
      for (const index of group) out.push(index);
      continue;
    }

    const index = readSourceIndex(row);
    if (index !== undefined) out.push(index);
  }

  return out;
};

/**
 * 给改行数 transform 的输出行打组级源序标记
 * @description 成员行没有 sourceIndex 时原样返回；Symbol 键不会进入 JSON IR
 */
export const withGroupProvenance = (row: DataRecord, members: Array<DataRecord>): DataRecord => {
  const indices = readSourceIndicesOf(members);
  return indices.length > 0 ? { ...row, [SOURCE_INDICES]: indices } : row;
};

/**
 * 给每行打源序标记
 * @description 已有行级或组级来源身份保持不变；未标记行才使用当前数组下标。object spread 会保留可枚举 symbol 属性，resolveFieldPath / JSON 都忽略它
 * @param rows 待标记的输入行
 * @returns 新数组及各行的浅拷贝；保留已有来源，为未标记行建立当前下标来源
 */
export const tagSourceIndex = (rows: Array<DataRecord>): Array<DataRecord> =>
  rows.map((row, index) =>
    readSourceIndex(row) !== undefined || readSourceIndices(row) !== undefined
      ? { ...row }
      : { ...row, [SOURCE_INDEX]: index },
  );
