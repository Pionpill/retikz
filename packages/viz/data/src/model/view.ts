import { RetikzDataError } from '../error';
import type { DataRecord } from '../shared';
import type { FieldModel, DataView } from './contract';
import { prepareFieldReader } from './field';

/** ⚡只判别连续值或类别值，异质输入不需要收集其余观测 */
const observeFieldType = (rows: Array<DataRecord>, name: string) => {
  const read = prepareFieldReader(name);
  let type: 'categorical' | 'continuous' | undefined;
  for (const row of rows) {
    const value = read(row);
    if (value === undefined || Number.isNaN(value)) continue;
    switch (typeof value) {
      case 'string':
        if (type === 'continuous') return undefined;
        type = 'categorical';
        break;
      case 'number':
        if (type === 'categorical' || !Number.isFinite(value)) return undefined;
        type = 'continuous';
        break;
      default:
        return undefined;
    }
  }
  return type;
};

/**
 * 由规范数据行和逻辑字段声明创建 `DataView`
 * @description 模型中省略 `type` 的字段会从 `rows` 中的规范值自动推断连续或分类类型；未列入 `model` 的行属性不会被自动提升为逻辑字段
 * @param rows 已归一化的数据行数组
 * @param model 逻辑字段列表，可省略字段类型待自动观察
 * @returns 包含行引用与完整字段模型的只读视图
 * @throws {RetikzDataError} 某字段声明了分类 `order`，但最终解析为连续或时间类型
 */
export const createDataView = (
  rows: Array<DataRecord>,
  model: Array<Pick<FieldModel[number], 'name' | 'type' | 'order'>>,
): DataView => ({
  rows,
  model: model.map(field => {
    const type = field.type ?? observeFieldType(rows, field.name);

    if (field.order !== undefined && type !== undefined && type !== 'categorical') {
      throw new RetikzDataError(
        `data: field "${field.name}" has order but resolves to ${type}; order only applies to categorical fields`,
      );
    }

    if (type === 'continuous' || type === 'temporal') return { name: field.name, type };
    return { ...field, type };
  }),
});
