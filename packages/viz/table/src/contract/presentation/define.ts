import type { JsonObject } from '@retikz/foundation';

import type { CellPresentationDefinition } from './types';

/**
 * 定义单元格呈现器并保留选项类型推断
 *
 * @template TOptions 经 `optionsSchema` 校验后传入 `present` 的 JSON 选项类型
 * @param definition 单元格呈现器定义
 * @returns 原样返回的单元格呈现器定义
 */
export const defineCellPresentation = <TOptions extends JsonObject>(
  definition: CellPresentationDefinition<TOptions>,
): CellPresentationDefinition<TOptions> => definition;
