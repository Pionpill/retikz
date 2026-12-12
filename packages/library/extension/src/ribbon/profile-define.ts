import type { JsonObject } from '@retikz/foundation';

import type { RibbonWidthProfileDefinition, InputRibbonWidthProfileDefinition } from './profile-types';

/**
 * 声明可注册的流带宽度函数定义
 * @description 在编写定义时通过泛型约束 `paramsSchema` 与 `widthAt` 的参数类型一致，并将结果统一为通用的 `RibbonWidthProfileDefinition` 以便装入宽度函数注册表
 * @template TParams 宽度函数参数的 JSON 对象类型，用于关联可选 `paramsSchema` 的解析结果与 `widthAt` 回调收到的 `params`，默认为 `JsonObject`
 * @param definition 包含宽度函数注册名、可选参数校验 schema 与宽度采样回调的定义对象
 * @returns 原样返回传入的定义对象（参数类型收拢为 `JsonObject`）
 */
export const defineRibbonWidthProfile = <TParams extends JsonObject = JsonObject>(
  definition: InputRibbonWidthProfileDefinition<TParams>,
): RibbonWidthProfileDefinition => {
  return definition as unknown as RibbonWidthProfileDefinition;
};
