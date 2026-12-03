import type { AffineMatrix } from '@retikz/math';
import { AFFINE_IDENTITY, multiplyAffine } from '@retikz/math';

import { RetikzTexError, RetikzTexErrorCode } from '../error';

const throwMalformedTransformError = (message: string): never => {
  throw new RetikzTexError(RetikzTexErrorCode.SvgMalformed, message);
};

const throwUnsupportedTransformError = (message: string): never => {
  throw new RetikzTexError(RetikzTexErrorCode.SvgUnsupported, message);
};

/**
 * 解析 SVG `transform` 属性值为单一二维仿射矩阵（支持 `translate`、`scale`、`matrix`，按出现顺序累积）
 * @description 空值返回单位矩阵；遇到不支持的函数或格式错误时抛出 `RetikzTexError`，由上层转换为诊断结果
 */
export const parseSvgTransform = (value: string | undefined): AffineMatrix => {
  const source = value?.trim();
  if (!source) return AFFINE_IDENTITY;

  let matrix: AffineMatrix = AFFINE_IDENTITY;
  const transformPattern = /([a-zA-Z][\w-]*)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  let cursor = 0;

  while ((match = transformPattern.exec(source)) !== null) {
    if (source.slice(cursor, match.index).trim().length > 0) {
      throwMalformedTransformError(`Malformed SVG transform syntax: ${source}`);
    }

    const functionName = match[1];
    const transformArguments = match[2]
      .split(/[\s,]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0)
      .map(Number);
    if (transformArguments.some(argument => !Number.isFinite(argument))) {
      throwMalformedTransformError(`Invalid SVG transform argument: ${match[0]}`);
    }

    const localMatrix: AffineMatrix = (() => {
      if (functionName === 'translate') {
        if (transformArguments.length < 1 || transformArguments.length > 2)
          throwMalformedTransformError(`Invalid translate transform: ${match[0]}`);
        return [1, 0, 0, 1, transformArguments[0] ?? 0, transformArguments[1] ?? 0];
      }

      if (functionName === 'scale') {
        if (transformArguments.length < 1 || transformArguments.length > 2)
          throwMalformedTransformError(`Invalid scale transform: ${match[0]}`);
        const scaleX = transformArguments[0] ?? 1;

        return [scaleX, 0, 0, transformArguments[1] ?? scaleX, 0, 0];
      }

      if (functionName === 'matrix') {
        if (transformArguments.length !== 6) throwMalformedTransformError(`Invalid matrix transform: ${match[0]}`);
        return [
          transformArguments[0],
          transformArguments[1],
          transformArguments[2],
          transformArguments[3],
          transformArguments[4],
          transformArguments[5],
        ];
      }

      return throwUnsupportedTransformError(`Unsupported SVG transform: ${functionName}`);
    })();
    matrix = multiplyAffine(matrix, localMatrix);
    cursor = transformPattern.lastIndex;
  }

  if (source.slice(cursor).trim().length > 0) {
    throwMalformedTransformError(`Malformed SVG transform syntax: ${source}`);
  }

  return matrix;
};
