import type { IRPlotAxisGuide, IRPlotLegendGuide } from '@retikz/plot';

import type { PlotViewBinding } from './input';
import type { InputPlotPositionScaleType } from './input-scales';

/** 坐标轴配置输入；网格通过轴级 `grid` 开启 */
export type InputPlotAxis = PlotViewBinding<'coordinateView' | 'facetId' | 'scaffoldId' | 'trackId'> & {
  /**
   * 绑定的定位维度：笛卡尔坐标下为 `x`（水平）或 `y`（垂直），极坐标下为 `x`（角向）或 `y`（径向），自定义坐标系使用对应 `CoordinateDefinition` 声明的角色名；不匹配合法维度集时在下沉阶段报错
   */
  dimension: string;
  /** 位置比例尺快捷配置；对内置维度等价于为同维度声明对应的位置比例尺 */
  scale?: InputPlotPositionScaleType;
  /** 轴线样式；`false` 隐藏轴线但保留刻度、标签与网格 */
  line?: IRPlotAxisGuide['line'];
  /** 刻度来源与刻度线样式；网格线复用同一批刻度 */
  ticks?: IRPlotAxisGuide['ticks'];
  /** 轴线交叉处的刻度与标签冲突处理策略 */
  crossing?: IRPlotAxisGuide['crossing'];
  /**
   * 刻度标签开关、格式化与文本样式；`false` 隐藏刻度标签
   * @default true
   */
  tickLabels?: IRPlotAxisGuide['tickLabels'];
  /**
   * 是否绘制对齐本轴刻度的网格线，或在组合坐标中指定网格投放目标
   * @default false
   */
  grid?: IRPlotAxisGuide['grid'];
  /** 轴线的放置侧或交叉位置 */
  placement?: IRPlotAxisGuide['placement'];
  /** 坐标轴标题的内容与外观 */
  title?: IRPlotAxisGuide['title'];
  /** 语义图层覆盖，控制坐标轴外层作用域在 Plot 内的 `zIndex` */
  layer?: IRPlotAxisGuide['layer'];
  /** 可选引导元素句柄，用于稳定标识生成的坐标轴 */
  id?: string;
};

/** 图例配置输入；`channel` 指定非位置通道，视觉形态由颜色比例尺或通道定义决定 */
export type InputPlotLegend = {
  /** 要展示的非位置通道，如 `color`、`size`、`opacity` 或 `shape` */
  channel: string;
  /** 消歧用的比例尺名称；同通道被多个比例尺驱动且省略此字段时在下沉阶段报错 */
  scale?: string;
  /** 图例标题，支持字符串、多行文本与富文本块 */
  title?: IRPlotLegendGuide['title'];
  /**
   * 图例所在边位置
   * @default 'right'
   */
  position?: 'right' | 'left' | 'top' | 'bottom';
  /** 条目排布方向；省略时左右边默认 `vertical`，上下边默认 `horizontal` */
  orient?: 'vertical' | 'horizontal';
  /** 连续色带的刻度来源；尺寸图例仅读取 `count`，离散色块与形状图例忽略此字段 */
  ticks?: IRPlotLegendGuide['ticks'];
  /**
   * 是否显示条目或刻度标签，以及连续色带的标签格式
   * @default true
   */
  tickLabels?: IRPlotLegendGuide['tickLabels'];
  /** 图例本地视觉令牌，覆盖 Plot 主题中的图例默认值 */
  style?: IRPlotLegendGuide['style'];
  /** 语义图层覆盖，控制图例外层作用域在 Plot 内的 `zIndex` */
  layer?: IRPlotLegendGuide['layer'];
};
