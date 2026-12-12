import type { ValueOf } from '@retikz/foundation';
import { array, boolean, enum as zodEnum, union } from 'zod';

/** 在解析嵌套 JSON 数据时支持递归展开的集合组件类型 */
export const DataExpandComponent = {
  /** 将非空 JSON 对象递归展开为映射组件 */
  Map: 'map',
  /** 将非空 JSON 数组递归展开为数组组件 */
  Array: 'array',
} as const;

export type DataExpandComponent = ValueOf<typeof DataExpandComponent>;

/**
 * 校验嵌套 JSON 数据的递归展开策略
 * @description 设为 `true` 时展开所有非空数组与对象，设为 `false` 时保留序列化文本，传入组件类型数组时仅展开指定集合类型
 * @default true
 */
export const DataExpandSchema = union([boolean(), array(zodEnum(DataExpandComponent))])
  .default(true)
  .describe('Expand nested nonempty JSON structures: true for all, false for text, or selected map/array components.');
