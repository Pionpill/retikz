import type { IRAxes } from '..';

type Axis = IRAxes['x'];

type Ticks = Exclude<Axis['ticks'], false | undefined>;

type TickSpacing = Extract<Ticks['source'], { kind: 'spacing' }>;

type AxisLabel = Extract<Axis['label'], { text: unknown }>;

type Origin = NonNullable<IRAxes['origin']>;

type OriginLabel = Extract<Origin['label'], { text: unknown }>;

/** 补齐默认值后的单轴刻度配置 */
export type CanonicalAxesTicks = Omit<Ticks, 'source' | 'labels' | 'side' | 'length' | 'endpointGap'> & {
  /** 刻度位置来源；采用步长模式时已补齐覆盖的半轴范围 */
  source: Exclude<Ticks['source'], TickSpacing> | Required<TickSpacing>;
  /** 刻度短线相对坐标轴伸出的方向 */
  side: NonNullable<Ticks['side']>;
  /** 刻度短线的总长度 */
  length: number;
  /** 刻度与坐标轴两端之间保留的最小距离 */
  endpointGap: number;
  /** 刻度文本标签配置；为 `false` 或省略时隐藏标签，启用时已补齐间距 */
  labels?:
    | false
    | (Exclude<Ticks['labels'], false | undefined> & {
        /** 刻度线末端到标签中心的间距 */
        offset: number;
      });
};

/** 展开轴长与标签简写、并补齐默认值后的单轴配置 */
export type CanonicalAxesAxis = Omit<Axis, 'extent' | 'line' | 'label' | 'ticks' | 'grid'> & {
  /** 已展开为显式正负半轴长度的坐标轴范围 */
  extent: Exclude<Axis['extent'], number>;
  /** 坐标轴基线配置；为 `false` 时仅隐藏基线，启用时已补齐两端箭头模式 */
  line:
    | false
    | (Exclude<Axis['line'], false | undefined> & {
        /** 坐标轴两端的箭头放置模式 */
        arrows: NonNullable<Exclude<Axis['line'], false | undefined>['arrows']>;
      });
  /** 坐标轴名称标签配置；为 `false` 时隐藏，启用时已补齐轴端位置与外延距离 */
  label:
    | false
    | (AxisLabel & {
        /** 名称标签所在的轴端方向 */
        end: NonNullable<AxisLabel['end']>;
        /** 标签中心超出所选轴端的距离 */
        offset: number;
      });
  /** 当前轴的刻度与刻度标签配置；为 `false` 或省略时隐藏刻度 */
  ticks?: false | CanonicalAxesTicks;
  /** 垂直于当前轴投影的辅助网格线配置；为 `false` 或省略时不绘制网格 */
  grid?:
    | false
    | (Exclude<Axis['grid'], false | undefined> & {
        /** 当前轴局部数学坐标系中的网格格点对齐基准 */
        offset: number;
      });
};

/** 供坐标轴编译管线消费的完整规范化配置 */
export type CanonicalAxes = Omit<IRAxes, 'x' | 'y' | 'origin'> & {
  /** 横轴的规范化配置 */
  x: CanonicalAxesAxis;
  /** 纵轴的规范化配置 */
  y: CanonicalAxesAxis;
  /** 已补齐坐标与原点标签配置的共享原点设置 */
  origin: Origin & {
    /** 横纵坐标轴交点在画布坐标系中的位置 */
    position: NonNullable<Origin['position']>;
    /** 共享原点处的静态标签配置；为 `false` 时不显示 */
    label:
      | false
      | (OriginLabel & {
          /** 原点标签中心相对交点向左下偏移的对角距离 */
          offset: number;
        });
  };
};
