import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';
import type { RibbonWidthResolution } from '../resolve';
import type { CanonicalRibbonSampling } from '../resolve';

/** 计算标准三次平滑插值权重，用于平滑过渡带宽变化 */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/**
 * 校验计算得到的带宽是否为有限非负数
 * @param width 待校验的带宽值
 * @param source 宽度来源描述，用于在报错信息中定位问题
 * @returns 校验通过后的带宽值
 * @throws 当带宽为非有限数或负数时抛出 `RetikzExtensionError`
 */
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

/** 区间带宽插值的输入参数 */
type InputRibbonWidthInterpolation = {
  /** 区间起点的带宽值 */
  from: number;
  /** 区间终点的带宽值 */
  to: number;
  /** 区间内的插值比例，通常位于 0 到 1 之间；超出范围时按插值公式直接外推而不做裁剪 */
  t: number;
  /** 插值方式：`linear` 为线性过渡，`smooth` 为三次平滑过渡，`step` 保持起点宽度不变 */
  mode: 'linear' | 'smooth' | 'step';
};

/**
 * 按指定插值方式计算区间内的带宽值
 * @description `step` 模式始终返回起点宽度；`linear` 与 `smooth` 模式直接按比例 `t` 计算结果，超出 0 到 1 范围时不自动裁剪
 * @param options 插值参数，包含起点宽度 `from`、终点宽度 `to`、区间比例 `t` 与插值模式 `mode`
 * @returns 计算得到的插值带宽
 */
export const interpolate = ({ from, to, t, mode }: InputRibbonWidthInterpolation): number => {
  if (mode === 'step') return from;
  const u = mode === 'smooth' ? smoothstep(t) : t;
  return from + (to - from) * u;
};

/**
 * 将已解析的带状路径宽度配置编译为按归一化位置求值的带宽函数
 * @description 根据宽度模式采用不同求值策略：`fixed` 恒定返回固定宽度；`taper` 在起止宽度间插值；
 * `stops` 按已排序的宽度控制点分段插值，并在创建函数时预校验各节点值；
 * `profile` 调用已绑定的宽度轮廓定义并校验每次求值结果
 * @param resolution 已完成轮廓绑定与参数校验的宽度解析结果
 * @param totalLength 中心线总弧长，用于传递给自定义宽度轮廓的 `widthAt` 回调
 * @returns 接收 0 到 1 归一化弧长位置并返回对应带宽的求值函数
 * @throws 当节点宽度非法、`profile` 缺少已绑定的定义或参数，或轮廓回调执行失败、返回非法宽度时抛出 `RetikzExtensionError`
 */
export const widthFunction = (resolution: RibbonWidthResolution, totalLength: number): ((offset: number) => number) => {
  const { width, definition: profile, params } = resolution;
  if (width.kind === 'fixed') return () => width.value;
  if (width.kind === 'taper')
    return offset => interpolate({ from: width.start, to: width.end, t: offset, mode: width.interpolation });

  if (width.kind === 'stops') {
    const stops = width.stops;
    const mode = width.interpolation;
    // 即使调用方直接构造宽度解析结果，也在创建采样函数时预先校验所有节点宽度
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
 * 计算中心线沿弧长均匀采样所需的点数
 * @description `fixed` 模式直接返回配置的固定点数；`adaptive` 模式按总弧长除以允许误差估算点数，
 * 并将结果限制在至少 2 个点且不超过 `maxSamples` 的范围内
 * @param sampling 已补全默认值的采样策略配置
 * @param totalLength 中心线总弧长
 * @returns 包含起终点在内的目标采样点数
 */
export const resolveSampleCount = (sampling: CanonicalRibbonSampling, totalLength: number): number => {
  if (sampling.kind === 'fixed') return sampling.samples;
  return Math.max(2, Math.min(sampling.maxSamples, Math.ceil(totalLength / sampling.tolerance) + 1));
};
