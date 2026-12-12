import { DataTransformDeclarationSchema } from '@retikz/data';
import type { ValueOf } from '@retikz/foundation';
import { NonBlankStringSchema } from '@retikz/foundation';
import { array, boolean, number } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { PlotLayerSchema } from '../plot/layer';

/**
 * 内置图元类型常量
 * @description 成员值即 IR 中 `mark.type` 的判别字符串，也可直接书写对应字面量（如 `'point'`），包含 `point`、`path`、`interval` 三类抽象几何图元
 */
export const BuiltinPlotMark = {
  /** 零维点图元：在坐标位置绘制散点、符号或文本节点 */
  Point: 'point',
  /** 一维路径图元：按顺序连接点列或端点，用于折线、曲线、面积、丝带或闭合轮廓 */
  Path: 'path',
  /** 区间图元：将各位置角色的区间积经坐标系投影为条形、矩形、扇区或色块 */
  Interval: 'interval',
} as const;

/** 视觉值来自字段、常量或其它显式映射的判别方式 */
export const MarkValueKind = {
  /** 从数据字段解析视觉值 */
  Field: 'field',
  /** 直接使用常量视觉值 */
  Constant: 'constant',
} as const;

/** 内置图元类型取值 */
export type BuiltinPlotMark = ValueOf<typeof BuiltinPlotMark>;

/** 图元视觉值来源判别取值 */
export type MarkValueKind = ValueOf<typeof MarkValueKind>;

/** 校验根变换之后执行、仅供当前标记消费的数据变换序列 */
export const MarkTransformSchema = array(DataTransformDeclarationSchema).describe(
  'Mark-local transform pipeline applied after the plot root transform to derive rows consumed only by this mark',
);

/** 各图元共享的身份、坐标视图与局部变换字段 */
export const markBase = {
  contributeToDomain: boolean()
    .default(true)
    .optional()
    .describe('Include data-space positions in inferred domains; edges never contribute'),
  id: NonBlankStringSchema.optional().describe('Optional mark handle used by generated scope and anchor targets'),
  defaultColorGroup: NonBlankStringSchema.optional().describe(
    'Optional semantic group whose marks share one sequential palette.series slot when no explicit color is authored',
  ),
  defaultColorIndex: number()
    .int()
    .nonnegative()
    .optional()
    .describe('Explicit fallback index in palette.series; authored paints and field encodings take precedence'),
  layer: PlotLayerSchema.optional().describe(
    'Semantic plot layer override applied to the outer mark scope; mark datum zIndex remains a separate style channel',
  ),
  coordinateView: NonBlankStringSchema.optional().describe(
    'Coordinate view id this mark is projected through; omit to use the plot composition default view',
  ),
  transforms: MarkTransformSchema.optional().describe(
    'Optional mark-local transform pipeline applied after the plot root transform',
  ),
};

/** 图元局部数据变换序列 */
export type IRPlotMarkTransform = ZodInfer<typeof MarkTransformSchema>;
