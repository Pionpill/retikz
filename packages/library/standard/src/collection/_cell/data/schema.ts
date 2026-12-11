import type { ValueOf } from '@retikz/foundation';
import { array, boolean, enum as zodEnum, union } from 'zod';

/** JSON data 中可按结构类型展开的组件 */
export const DataExpandComponent = {
  /** 递归展示为 Map */
  Map: 'map',
  /** 递归展示为 Array */
  Array: 'array',
} as const;

export type DataExpandComponent = ValueOf<typeof DataExpandComponent>;

/** 校验嵌套 JSON 的展开策略：全部展开、保持文本或仅展开指定的 Map／Array 结构 */
export const DataExpandSchema = union([boolean(), array(zodEnum(DataExpandComponent))])
  .default(true)
  .describe('Expand nested nonempty JSON structures: true for all, false for text, or selected map/array components.');
