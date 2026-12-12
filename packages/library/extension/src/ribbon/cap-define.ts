import type { JsonObject } from '@retikz/foundation';

import type { RibbonCapDefinition } from './cap-types';

/**
 * 声明可注册的流带端帽定义
 * @description 在编写定义时通过泛型约束 `paramsSchema` 与 `resolve` 的参数类型一致，并将结果统一为通用的 `RibbonCapDefinition` 以便装入端帽注册表
 * @template TParams 端帽参数的 JSON 对象类型，用于关联 `paramsSchema` 的解析结果与 `resolve` 回调收到的 `params`
 * @param definition 包含端帽注册名、参数校验 schema 与几何构造回调的定义对象
 * @returns 原样返回传入的定义对象（参数类型收拢为 `JsonObject`）
 */
export const defineRibbonCap = <TParams extends JsonObject>(
  definition: RibbonCapDefinition<TParams>,
): RibbonCapDefinition => {
  return definition as unknown as RibbonCapDefinition;
};
