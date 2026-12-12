import type { AnyPositionAdjustmentDefinition } from '../../contract';
import { extractPositionAdjustmentKind } from '../../contract';
import { RetikzPlotError } from '../../error';
import { jitterPositionAdjustment } from './jitter';

/** 内置位置调整定义集合 */
export const BUILTIN_POSITION_ADJUSTMENTS: ReadonlyArray<AnyPositionAdjustmentDefinition> = [jitterPositionAdjustment];

/**
 * 合并内置与自定义位置调整定义并建立按 `kind` 索引的注册表
 * @param custom 自定义位置调整定义列表；省略时仅包含内置定义
 * @returns 按位置调整 `kind` 索引的完整注册表
 * @throws {RetikzPlotError} 当自定义定义与内置或已有定义重复注册同一 `kind` 时抛出
 */
export const resolvePositionAdjustmentRegistry = (
  custom?: ReadonlyArray<AnyPositionAdjustmentDefinition>,
): Map<string, AnyPositionAdjustmentDefinition> => {
  const registry = new Map<string, AnyPositionAdjustmentDefinition>();

  for (const definition of [...BUILTIN_POSITION_ADJUSTMENTS, ...(custom ?? [])]) {
    const kind = extractPositionAdjustmentKind(definition.schema);
    if (registry.has(kind)) {
      throw new RetikzPlotError(`plot: duplicate position adjustment registration: "${kind}"`);
    }

    registry.set(kind, definition);
  }

  return registry;
};
