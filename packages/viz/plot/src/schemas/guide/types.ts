import type { infer as ZodInfer } from 'zod';

import type {
  AxisGuideSchema,
  GuideSchema,
  GuideTickLabelFormatSchema,
  GuideTickSourceSchema,
  LegendGuideSchema,
} from './schema';

/**
 * 图例绑定的非位置通道名
 * @description 需为非空字符串；该通道是否存在以及是否产出图例描述符由通道注册表在编译阶段解析
 */
export type LegendChannelValue = string;

/**
 * 坐标轴绑定的坐标系定位维度名
 * @description 需为非空字符串；该维度是否受当前坐标系支持由 `CoordinateDefinition.roles` 校验
 */
export type GuideDimensionValue = string;

/** 引导组件 IR，可为坐标轴或图例 */
export type IRPlotGuide = ZodInfer<typeof GuideSchema>;

/** 引导组件的刻度来源配置 */
export type IRPlotGuideTickSource = ZodInfer<typeof GuideTickSourceSchema>;

/** 引导组件的刻度标签格式配置 */
export type IRPlotGuideTickLabelFormat = ZodInfer<typeof GuideTickLabelFormatSchema>;

/** 坐标轴引导组件 IR，包含轴线、刻度、标签与可选网格 */
export type IRPlotAxisGuide = ZodInfer<typeof AxisGuideSchema>;

/** 图例引导组件 IR，具体展现形式由颜色比例尺或通道定义决定 */
export type IRPlotLegendGuide = ZodInfer<typeof LegendGuideSchema>;
