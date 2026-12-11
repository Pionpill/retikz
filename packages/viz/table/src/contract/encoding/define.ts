import type { JsonObject } from '@retikz/foundation';

import type { CellVisualScaleDefinition } from './types';

/**
 * 定义单元格视觉比例尺能力并保留选项类型推断
 *
 * @template TOptions 经 `optionsSchema` 校验后传入 `resolve` 的 JSON 选项类型
 * @param definition 单元格视觉比例尺定义
 * @returns 原样返回的单元格视觉比例尺定义
 */
export const defineCellVisualScale = <TOptions extends JsonObject>(
  definition: CellVisualScaleDefinition<TOptions>,
): CellVisualScaleDefinition<TOptions> => definition;
