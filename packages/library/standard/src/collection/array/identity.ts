import { NonNegativeIntegerSchema } from '@retikz/foundation';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../_shared';

/**
 * 根据数组标识与从零开始的下标生成直属单元格的标准标识，供 `cellIdMode` 为 `'index'` 时构造或引用对应单元格
 * @description 该函数仅校验参数格式并拼接字符串，不检查目标数组中该下标是否实际存在
 * @param arrayId 非空白的数组节点标识
 * @param index 直属单元格从 0 开始的非负整数下标
 * @returns 由 `arrayId`、连字符与零基下标拼接而成的单元格标识
 * @throws 当 `arrayId` 为空或仅含空白字符，或 `index` 不是非负整数时抛出 `RetikzStandardError`（错误码为 `RetikzStandardErrorCode.AuthoringInvalid`）
 */
export const getArrayCellId = (arrayId: string, index: number): string => {
  if (arrayId.trim() === '')
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Array cell identity requires a non-blank parent id.',
      details: { arrayId },
    });
  if (!NonNegativeIntegerSchema.safeParse(index).success) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Array cell identity requires a nonnegative integer index.',
      details: { arrayId, index },
    });
  }

  return `${arrayId}-${index}`;
};
