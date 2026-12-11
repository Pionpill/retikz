import type { IRDataScalarValue } from '@retikz/data';
import type { JsonObject } from '@retikz/foundation';
import type { infer as ZodInfer, ZodType } from 'zod';

import type { DeepReadonly } from '../../shared';
import type { TableLegendDescriptorSchema } from './schema';

/** 解析视觉比例尺时可读取的表格样式默认调色板 */
export type CellVisualScaleResolveContext = Readonly<{
  /** 默认分类调色板 */
  categoricalColors?: ReadonlyArray<string>;
  /** 默认连续双色端点 */
  sequentialColors?: readonly [string, string];
}>;

/** 单个单元格视觉比例尺的运行时解析结果 */
export type CellVisualScaleResolution = Readonly<{
  /**
   * 将单元格原始标量值映射为颜色字符串
   *
   * @param value 规范单元格的原始标量值
   * @returns 映射得到的 CSS 颜色；不在定义域内或无法映射时返回 `undefined`
   */
  of: (value: IRDataScalarValue) => string | undefined;
  /** 图例表现形式，连续色带或离散色块 */
  legendForm: 'ramp' | 'swatch';
  /** 与图例描述共享的已解析值域 */
  domain: ReadonlyArray<IRDataScalarValue>;
  /** 与图例描述共享的已解析颜色范围 */
  range: ReadonlyArray<string>;
  /** 阈值分段比例尺使用的严格递增边界值列表 */
  edges?: ReadonlyArray<number>;
}>;

/**
 * 单元格视觉比例尺的扩展定义契约
 *
 * @template TOptions 经 `optionsSchema` 校验后传入 `resolve` 的 JSON 选项类型，默认为 `JsonObject`
 */
export type CellVisualScaleDefinition<TOptions extends JsonObject = JsonObject> = Readonly<{
  /** 视觉比例尺在注册表中的唯一名称 */
  name: string;
  /** 校验 JSON 选项的运行时 schema */
  optionsSchema: ZodType<TOptions>;
  /**
   * 根据选项、命中单元格的原始值与样式调色板构建单次解析结果
   *
   * @param options 经 `optionsSchema` 校验后的比例尺选项
   * @param values 当前视觉编码选中的单元格原始标量值列表
   * @param context 同次编译解析出的表格样式调色板上下文
   * @returns 解析成功时返回比例尺实例；输入不足以构建映射时返回 `undefined`
   */
  resolve: (
    options: TOptions,
    values: ReadonlyArray<IRDataScalarValue>,
    context: CellVisualScaleResolveContext,
  ) => CellVisualScaleResolution | undefined;
}>;

/** 擦除选项泛型后的单元格视觉比例尺定义，供注册表统一持有 */
export type AnyCellVisualScaleDefinition = Omit<CellVisualScaleDefinition, 'optionsSchema' | 'resolve'> & {
  /** 供异构注册表统一校验的选项 schema */
  optionsSchema: ZodType;
  /**
   * 运行时比例尺解析函数，由注册表在 `optionsSchema` 校验后调用
   *
   * @param options 经 `optionsSchema` 校验后的选项值
   * @param values 当前视觉编码选中的单元格原始标量值列表
   * @param context 同次编译解析出的表格样式调色板上下文
   * @returns 解析成功时返回比例尺实例；否则返回 `undefined`
   */
  resolve: (
    options: never,
    values: ReadonlyArray<IRDataScalarValue>,
    context: CellVisualScaleResolveContext,
  ) => CellVisualScaleResolution | undefined;
};

/** 表格视觉比例尺产出的领域图例描述 */
export type TableLegendDescriptor = DeepReadonly<ZodInfer<typeof TableLegendDescriptorSchema>>;
