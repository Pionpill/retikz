import type { IRPosition } from '@retikz/core';
import type { CurveSegmentSample, Vector2 } from '@retikz/math';
import { isFinitePoint, vector2 } from '@retikz/math';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../../errors';
import type { RibbonAlignment } from '../../constants';
import type { RibbonCrossSection } from '../types';

/** 计算带状路径单个横截面所需的中心线采样、宽度函数与端点轴向 */
type InputRibbonCrossSection = {
  /** 中心线当前采样点的位置及单位切向量 */
  sample: CurveSegmentSample;
  /** 沿中心线累计长度归一化后的采样位置，范围为 0 到 1 */
  offset: number;
  /** 接收 0 到 1 归一化位置并返回有限非负带宽的求值函数 */
  widthAt: (offset: number) => number;
  /** 已归一化的显式端面轴向覆盖，仅在起点或终点生效 */
  endpointAxes: {
    /** 起点横截面的显式单位轴向 */
    start?: Vector2;
    /** 终点横截面的显式单位轴向 */
    end?: Vector2;
  };
  /** 带宽相对中心线分配到左侧、右侧或两侧居中对齐的方式 */
  align: RibbonAlignment;
  /** 统一处理输出坐标精度的取整函数 */
  round: (n: number) => number;
};

/**
 * 计算中心线指定采样点处的带状路径横截面几何
 * @description 默认沿中心线切向的法线方向展开横截面；若在起点或终点配置了显式端面轴向，
 * 则自动将其定向到与默认法线同侧，避免横截面翻转。带宽根据对齐方式 `align` 分配到中心线左右两侧
 * @param input 横截面计算输入，包含采样点 `sample`、归一化位置 `offset`、宽度函数 `widthAt`、端点轴向 `endpointAxes`、对齐方式 `align` 与取整函数 `round`
 * @returns 包含取整后的中心点、左右边界点、切向、横截面单位轴向与带宽的横截面结果
 * @throws 当显式端面方向与中心线切向平行，或计算出的左右边界点包含非有限坐标时抛出 `RetikzExtensionError`
 */
export const ribbonCrossSection = ({
  sample,
  offset,
  widthAt,
  endpointAxes,
  align,
  round,
}: InputRibbonCrossSection): RibbonCrossSection => {
  const width = widthAt(offset);
  const tangent = sample.tangent;
  const explicit = offset === 0 ? endpointAxes.start : offset === 1 ? endpointAxes.end : undefined;
  const reference = vector2.normal(tangent);
  let normal = reference;
  if (explicit !== undefined) {
    const dot = explicit[0] * reference[0] + explicit[1] * reference[1];
    if (Math.abs(dot) < 1e-8)
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.GeometryInvalid,
        message: 'Ribbon section direction must not be parallel to the centerline tangent.',
        details: { offset, direction: explicit },
      });

    normal = dot < 0 ? [-explicit[0], -explicit[1]] : explicit;
  }

  const leftOffset = align === 'right' ? 0 : align === 'left' ? width : width / 2;
  const rightOffset = align === 'left' ? 0 : align === 'right' ? width : width / 2;
  const left: IRPosition = [
    round(sample.point[0] + normal[0] * leftOffset),
    round(sample.point[1] + normal[1] * leftOffset),
  ];
  const right: IRPosition = [
    round(sample.point[0] - normal[0] * rightOffset),
    round(sample.point[1] - normal[1] * rightOffset),
  ];
  if (!isFinitePoint(left) || !isFinitePoint(right)) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: 'Ribbon sampling produced a non-finite coordinate; check width profile output.',
      details: { left, right, sample: sample.point, width },
    });
  }

  return {
    center: [round(sample.point[0]), round(sample.point[1])],
    left,
    right,
    tangent,
    axis: normal,
    width,
  };
};
