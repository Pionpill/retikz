import { NonNegativeIntegerSchema } from '@retikz/foundation';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../_shared/errors';

/**
 * 返回直属格子的零基行列 id，不检查位置是否存在
 * @param matrixId 非空白 Matrix id
 * @param row 非负安全整数行坐标
 * @param column 非负安全整数列坐标
 * @returns 由 Matrix id 和零基行列坐标组成的单元格 id
 * @throws 父 id 为空白或下标不是非负整数时抛出 RetikzStandardError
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
