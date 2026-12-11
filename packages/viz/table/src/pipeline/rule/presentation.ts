import { TableCellPayloadKind } from '../../schemas';
import { deepFreeze } from '../../shared';
import type { InputTableCellPresentation } from '../presentation';
import type { TableCellPlanResolution } from './types';

/**
 * 将已解析的单元格计划按规范顺序投影为呈现阶段输入载体
 *
 * @param plans 按规范单元格顺序排列的单元格计划列表
 * @returns 已递归冻结的呈现阶段载体列表
 */
export const presentationInputsOfTableCellPlans = (
  plans: ReadonlyArray<TableCellPlanResolution>,
): ReadonlyArray<InputTableCellPresentation> =>
  deepFreeze(
    plans.map(plan =>
      plan.kind === TableCellPayloadKind.Value
        ? {
            kind: plan.kind,
            ...(plan.cellId === undefined ? {} : { cellId: plan.cellId }),
            presentation: structuredClone(plan.presentation),
            appearance: plan.appearance,
          }
        : {
            kind: plan.kind,
            ...(plan.cellId === undefined ? {} : { cellId: plan.cellId }),
            appearance: plan.appearance,
          },
    ),
  );
