import type { JsonObject } from '@retikz/foundation';

import type { CellFormatterDefinition } from './types';

/**
 * 定义单元格格式化器并保留选项类型推断
 *
 * @template TOptions 经 `optionsSchema` 校验后传入 `format` 的 JSON 选项类型
 * @param definition 单元格格式化器定义
 * @returns 原样返回的单元格格式化器定义
 */
export const defineCellFormatter = <TOptions extends JsonObject>(
  definition: CellFormatterDefinition<TOptions>,
): CellFormatterDefinition<TOptions> => definition;
