import type {
  IRPlotBandScale,
  IRPlotDomainPadding,
  IRPlotLogScale,
  IRPlotPointScale,
  IRPlotSymlogScale,
} from '@retikz/plot';

/** 位置比例尺可配置的坐标维度 */
export type InputPlotScaleDimension = 'x' | 'y';

/** 作者侧支持的位置比例尺类型 */
export type InputPlotPositionScaleType = 'linear' | 'time' | 'band' | 'point' | 'log' | 'sqrt' | 'symlog' | 'radial';

/** 支持连续定义域配置的位置比例尺类型 */
type InputPlotContinuousPositionScaleType = Exclude<InputPlotPositionScaleType, 'band' | 'point'>;

/** 位置比例尺定义域留白输入 */
type InputDomainPadding = IRPlotDomainPadding;

/** 位置比例尺公共输入字段 */
type ScaleBaseProps = {
  /** 绑定的定位维度；极坐标下 `x` 为角向，`y` 为径向 */
  dimension: InputPlotScaleDimension;
  /** 位置留白；分类比例尺保留类别域并压缩输出范围 */
  domainPadding?: InputDomainPadding;
};

/** 连续位置比例尺配置 */
type ContinuousScaleProps = ScaleBaseProps & {
  /** 显式数值或时间定义域；省略时从绑定数据推断 */
  domain?: [number, number];
  /** 单值定义域的展开跨度；省略时按比例尺类型默认处理 */
  singleValueSpan?: number;
} & (
    | {
        /** 对数位置比例尺 */
        type: 'log';
        /**
         * 对数底数
         * @default 10
         */
        base?: IRPlotLogScale['base'];
        constant?: never;
      }
    | {
        /** 对称对数位置比例尺 */
        type: 'symlog';
        base?: never;
        /**
         * 线性区宽度常数
         * @default 1
         */
        constant?: IRPlotSymlogScale['constant'];
      }
    | {
        /** 除 `log` 与 `symlog` 外的连续位置比例尺 */
        type: Exclude<InputPlotContinuousPositionScaleType, 'log' | 'symlog'>;
        base?: never;
        constant?: never;
      }
  );

/** 分类点位比例尺配置 */
type PointScaleProps = ScaleBaseProps & {
  /** 分类点位比例尺类型 */
  type: 'point';
  /** 显式分类定义域；省略时按数据出现顺序推断 */
  domain?: IRPlotPointScale['domain'];
  /**
   * 首尾外侧留白占步长的比例
   * @default 0.5
   */
  padding?: IRPlotPointScale['padding'];
  /**
   * 首尾留白在范围两端的分配比例
   * @default 0.5
   */
  align?: IRPlotPointScale['align'];
};

/** 分类带宽比例尺配置 */
type BandScaleProps = ScaleBaseProps & {
  /** 分类带宽比例尺类型 */
  type: 'band';
  /** 显式分类定义域；省略时按数据出现顺序推断 */
  domain?: IRPlotBandScale['domain'];
  /**
   * 相邻带宽间距占步长的比例
   * @default 0.1
   */
  paddingInner?: IRPlotBandScale['paddingInner'];
  /** 首尾外侧留白占步长的比例；省略时等于 `paddingInner` */
  paddingOuter?: IRPlotBandScale['paddingOuter'];
  /**
   * 首尾留白在范围两端的分配比例
   * @default 0.5
   */
  align?: IRPlotBandScale['align'];
};

/** 声明某个坐标维度所用的位置比例尺输入 */
export type InputPlotScale = ContinuousScaleProps | BandScaleProps | PointScaleProps;
