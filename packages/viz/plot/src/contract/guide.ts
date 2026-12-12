import type { IRScope } from '@retikz/core';
import type { BoundsRect } from '@retikz/math';

import type { IRPlotAxisGuide } from '../schemas';
import type { PlotLabelMeasure } from '../shared';
import type { PolarCoordinateFrame } from './coordinate';
import type { ProvenanceContext } from './provenance';
import type { PositionScale, TickSet } from './scale';

/**
 * 坐标轴引导组件下沉上下文
 * @description 笛卡尔坐标系使用 `plotArea`、`projectX`、`projectY` 与对应刻度集；极坐标系由 `frame` 驱动圆心、半径与角度几何
 */
export type GuideContext = {
  /** 当前 Core 编译环境的标签测量函数 */
  textMeasurer: PlotLabelMeasure;
  /** 缩进后的绘图区矩形，用于笛卡尔坐标轴线与网格框 */
  plotArea: BoundsRect;
  /** x 维位置比例尺（含 band 中心），供笛卡尔坐标轴使用 */
  projectX: PositionScale;
  /** y 维位置比例尺，供笛卡尔坐标轴使用 */
  projectY: PositionScale;
  /** x 轴刻度集，供坐标轴与同维网格复用 */
  xTicks: TickSet;
  /** y 轴刻度集，供坐标轴与同维网格复用 */
  yTicks: TickSet;
  /** 标签字号，与布局测量保持一致 */
  fontSize: number;
  /** 坐标轴标题或组合标签与坐标轴之间的固定间距；省略时使用默认间距 */
  labelGap?: number;
  /**
   * 一维直线坐标系的轴向覆盖（仅 `cartesian1D` 提供）
   * @description 一维笛卡尔坐标系单维角色恒为 `x`，指定此字段时按其值决定屏幕水平或垂直方向
   */
  axisOrientation?: 'horizontal' | 'vertical';
  /** 极坐标帧（在 `polar2D` 或 `polar1D` 下提供），用于角向与径向几何计算 */
  frame?: PolarCoordinateFrame;
  /** 角向刻度集，供极坐标角向坐标轴与网格复用 */
  angularTicks?: TickSet;
  /** 径向刻度集，供极坐标径向坐标轴与网格复用 */
  radialTicks?: TickSet;
};

/** 坐标轴引导组件下沉结果，包含可选网格层与坐标轴层 */
export type LoweredGuide = {
  /** 网格层 Scope；启用网格且存在刻度或定义域边界时非空，否则为 `null` */
  gridLayer: IRScope | null;
  /** 坐标轴层 Scope，包含轴线、刻度线与可选标签；无可见元素时为 `null` */
  axisLayer: IRScope | null;
};

/**
 * 坐标轴引导组件下沉函数签名
 * @param guide 待下沉的坐标轴引导组件配置
 * @param ctx 坐标轴下沉上下文
 * @param provenance 可选的数据来源追踪上下文
 * @returns 下沉生成的网格层与坐标轴层 Scope
 */
export type GuideLowerer = (guide: IRPlotAxisGuide, ctx: GuideContext, provenance?: ProvenanceContext) => LoweredGuide;
