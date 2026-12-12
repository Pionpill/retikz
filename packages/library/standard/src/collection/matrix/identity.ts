import { NonNegativeIntegerSchema } from '@retikz/foundation';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../_shared/errors';

/**
 * 根据矩阵 `id` 与从零开始的行列坐标，计算按索引命名模式（`cellIdMode: 'index'`）下对应单元格的 `id`
 * @description 仅按 `${matrixId}-${row}-${column}` 规则生成标识，不校验该坐标是否在某个矩阵的实际维度范围内
 * @param matrixId 所属矩阵的 `id`，不能为空白字符串
 * @param row 从零开始的行坐标，必须为非负安全整数
 * @param column 从零开始的列坐标，必须为非负安全整数
 * @returns 由矩阵 `id` 与行列坐标拼装而成的单元格 `id`
 * @throws 当 `matrixId` 为空白字符串，或 `row`、`column` 不是非负安全整数时抛出 `RetikzStandardError`
 */
export const getMatrixCellId = (matrixId: string, row: number, column: number): string => {
  if (matrixId.trim() === '')
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Matrix cell identity requires a non-blank parent id.',
      details: { matrixId },
    });
  if (!NonNegativeIntegerSchema.safeParse(row).success || !NonNegativeIntegerSchema.safeParse(column).success)
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Matrix cell identity requires nonnegative integer coordinates.',
      details: { matrixId, row, column },
    });

  return `${matrixId}-${row}-${column}`;
};
