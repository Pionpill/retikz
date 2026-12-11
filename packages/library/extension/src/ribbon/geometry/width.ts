import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';
import type { RibbonWidthResolution } from '../resolve';
import type { CanonicalRibbonSampling } from '../resolve';

const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** 校验宽度函数输出：ribbon 宽度必须是有限且非负的数 */
const checkedRibbonWidth = (width: number, source: string): number => {
  if (!Number.isFinite(width) || width < 0) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: `Ribbon width ${source} produced ${String(width)}; width must be a finite nonnegative number.`,
      details: { source, width },
    });
  }

  return width;
};

/** 按指定插值模式在两个宽度值之间取样 */
type InputRibbonWidthInterpolation = {
  /** 区间起点的宽度值 */
  from: number;
  /** 区间终点的宽度值 */
  to: number;
  /** 调用者提供的区间内比例，本函数不裁剪到 0 到 1 */
  t: number;
  /** 线性、三次平滑或保持起点值的阶梯插值方式 */
  mode: 'linear' | 'smooth' | 'step';
};

/** 按给定区间比例插值宽度；step 始终取起点值，其他模式不裁剪比例 */
export const interpolate = ({ from, to, t, mode }: InputRibbonWidthInterpolation): number => {
  if (mode === 'step') return from;
  const u = mode === 'smooth' ? smoothstep(t) : t;
  return from + (to - from) * u;
};

/**
 * 把 IRRibbonWidth 解析为 offset∈[0,1] → width 的函数
 * @description fixed 取常量；taper 插值首尾宽度；stops 消费已排序节点；profile 消费已解析的 Definition 与参数
 */
export const widthFunction = (resolution: RibbonWidthResolution, totalLength: number): ((offset: number) => number) => {
  const { width, definition: profile, params } = resolution;
  if (width.kind === 'fixed') return () => width.value;
  if (width.kind === 'taper')
    return offset => interpolate({ from: width.start, to: width.end, t: offset, mode: width.interpolation });

  if (width.kind === 'stops') {
    const stops = width.stops;
    const mode = width.interpolation;
    // 独立调用也可构造 width resolution；静态值在创建采样函数时准入一次
    for (const stop of stops) checkedRibbonWidth(stop.value, 'stop');

    return offset => {
      if (offset === 1) return stops[stops.length - 1].value;
      if (offset <= stops[0].offset) return stops[0].value;

      for (let i = 1; i < stops.length; i += 1) {
        const prev = stops[i - 1];
        const next = stops[i];
        if (offset <= next.offset) {
          const span = next.offset - prev.offset;
          const localT = span === 0 ? 1 : (offset - prev.offset) / span;

          return checkedRibbonWidth(
            interpolate({ from: prev.value, to: next.value, t: localT, mode }),
            `stops profile at offset ${offset}`,
          );
        }
      }

      return stops[stops.length - 1].value;
    };
  }

  if (profile === undefined || params === undefined) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.ResolveInvalid,
      message: `Ribbon width profile '${width.name}' has no resolving-phase provider binding.`,
      details: { profile: width.name },
    });
  }

  return offset => {
    let rawWidth: number;

    try {
      rawWidth = profile.widthAt({ offset, length: totalLength, params });
    } catch (cause) {
      if (cause instanceof RetikzExtensionError) throw cause;

      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.ResolveInvalid,
        message: `Ribbon width profile '${width.name}' widthAt failed at offset ${String(offset)}.`,
        details: { length: totalLength, offset, profile: width.name },
        cause,
      });
    }

    return checkedRibbonWidth(rawWidth, `profile "${width.name}" at offset ${offset}`);
  };
};

/**
 * 解析 ribbon 采样数
 * @description sampling 是唯一采样入口。adaptive 按总长 / tolerance 估算并受 maxSamples 限制
 */
export const resolveSampleCount = (sampling: CanonicalRibbonSampling, totalLength: number): number => {
  if (sampling.kind === 'fixed') return sampling.samples;
  return Math.max(2, Math.min(sampling.maxSamples, Math.ceil(totalLength / sampling.tolerance) + 1));
};
