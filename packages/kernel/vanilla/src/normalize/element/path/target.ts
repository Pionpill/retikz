import type { IRAxisLineTarget, IRTarget } from '@retikz/core';

import { RetikzVanillaError, RetikzVanillaErrorCode } from '../../../error';
import { parseNodeTarget } from './node';
import type { InputAxisLineTarget, InputTarget } from './path';

/** TikZ 风格相对偏移字面量正则：捕获 `+` / `++` 前缀 + dx / dy 数值 */
const RELATIVE_NUMBER = '-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';

const RELATIVE_OFFSET_RE = new RegExp(`^(\\+{1,2})\\s*(${RELATIVE_NUMBER})\\s*,\\s*(${RELATIVE_NUMBER})$`);

const RELATIVE_LIKE_RE = /^\+.*,/;

/**
 * 将路径目标输入中的字符串简写解析为标准 `IRTarget` 对象
 * @description `'+dx,dy'` 转为非累积相对偏移 `{ relative: [dx, dy] }`，`'++dx,dy'` 转为累积相对偏移 `{ relativeAccumulate: [dx, dy] }`，其余字符串交由 `parseNodeTarget` 解析为节点引用；非字符串目标原样返回
 * @param input 路径目标或字符串简写
 * @returns 标准 `IRTarget` 对象或坐标元组
 * @throws 相对偏移语法错误、坐标非有限或节点简写无效时抛出 `RetikzVanillaError`
 */
export const parseTargetSugar = (input: InputTarget): IRTarget => {
  if (typeof input !== 'string') return input;

  const match = input.match(RELATIVE_OFFSET_RE);
  if (!match) {
    if (RELATIVE_LIKE_RE.test(input)) {
      throw new RetikzVanillaError(
        RetikzVanillaErrorCode.Normalize,
        `parseTargetSugar: invalid relative offset '${input}'; expected '+x,y' or '++x,y'`,
      );
    }

    return parseNodeTarget(input);
  }

  const plus = match[1];
  const dx = Number(match[2]);
  const dy = Number(match[3]);
  if (!Number.isFinite(dx) || !Number.isFinite(dy))
    throw new RetikzVanillaError(
      RetikzVanillaErrorCode.Normalize,
      `parseTargetSugar: non-finite relative offset '${input}'`,
    );
  if (plus === '++') {
    return { relativeAccumulate: [dx, dy] };
  }

  return { relative: [dx, dy] };
};

/** 单轴目标只接受节点简写；类型化的直角坐标和节点引用直接沿用 */
export const parseAxisLineTarget = (input: InputAxisLineTarget): IRAxisLineTarget => {
  if (typeof input !== 'string') return input;
  if (RELATIVE_LIKE_RE.test(input)) {
    throw new RetikzVanillaError(RetikzVanillaErrorCode.Normalize, 'axis-line target cannot be a relative offset');
  }
  return parseNodeTarget(input);
};
