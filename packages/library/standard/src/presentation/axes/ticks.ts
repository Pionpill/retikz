import { enumerateLattice } from '../_shared/lattice';
import { AxesTickExtent, AxesTickSourceKind } from './constants';

interface CanonicalAxesExtent {
  negative: number;
  positive: number;
}

type InputAxesExtent = number | CanonicalAxesExtent;

type InputAxesTickSource =
  | {
      kind: typeof AxesTickSourceKind.Spacing;
      spacing: number;
      extent: (typeof AxesTickExtent)[keyof typeof AxesTickExtent];
    }
  | {
      kind: typeof AxesTickSourceKind.Values;
      values: Array<number>;
    };

/**
 * 将对称轴长简写展开为显式的正负方向长度
 * @param extent 单一正数（正负两半轴等长）或显式正负半轴长度对象
 * @returns 包含 `negative` 与 `positive` 长度的规范化对象
 */
export const resolveAxesExtent = (extent: InputAxesExtent): CanonicalAxesExtent =>
  typeof extent === 'number' ? { negative: extent, positive: extent } : extent;

/**
 * 计算规则刻度在单轴局部数学坐标系中实际覆盖的有符号数值区间
 * @param extent 已规范化的单轴正负半轴长度
 * @param tickExtent 规则刻度覆盖的半轴范围
 * @returns 对应的闭区间下界 `min` 与上界 `max`
 */
export const axesTickRangeOf = (
  extent: CanonicalAxesExtent,
  tickExtent: (typeof AxesTickExtent)[keyof typeof AxesTickExtent],
): { min: number; max: number } => ({
  min: tickExtent === AxesTickExtent.Positive ? 0 : -extent.negative,
  max: tickExtent === AxesTickExtent.Negative ? 0 : extent.positive,
});

/**
 * 枚举单轴上实际应绘制的刻度数值列表
 * @description 按间距模式枚举时会以原点为基准生成格点并排除原点本身；两种来源均会过滤掉距任意轴端小于 `endpointGap` 的刻度
 * @param source 刻度来源配置（固定步长或显式数值列表）
 * @param extent 已规范化的单轴正负半轴长度
 * @param endpointGap 刻度与轴线两端之间必须保留的最小距离
 * @returns 经过原点排除与端点留白过滤后的刻度数值数组
 * @throws {RetikzStandardError} 固定步长模式下的格点序号越界或数量超限时抛出 `SchemaInvariant` 错误
 */
export const enumerateAxesTickValues = (
  source: InputAxesTickSource,
  extent: CanonicalAxesExtent,
  endpointGap: number,
): Array<number> => {
  const values =
    source.kind === AxesTickSourceKind.Values
      ? source.values
      : enumerateLattice({
          ...axesTickRangeOf(extent, source.extent),
          spacing: source.spacing,
          origin: 0,
          includeBoundary: false,
        })
          .filter(value => value.index !== 0)
          .map(value => value.value);

  return values.filter(value => value + extent.negative >= endpointGap && extent.positive - value >= endpointGap);
};
