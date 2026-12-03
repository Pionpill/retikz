import { RetikzDataError } from '../error';
import type { ExternalRow } from '../shared';
import type { DataTransformModel, DataView } from './contract';
import { prepareFieldReader } from './field';

/** ⚡只判别连续值或类别值，异质输入不需要收集其余观测 */
const observeFieldType = (rows: Array<ExternalRow>, name: string) => {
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

/** 从完整逻辑模型与规范值观测创建视图；不将额外 payload 升格为逻辑字段 */
export const createDataView = (
  rows: Array<ExternalRow>,
  model: Array<Pick<DataTransformModel[number], 'name' | 'type' | 'order'>>,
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
