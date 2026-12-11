import type { IRDataScalarValue } from '@retikz/data';
import type { JsonObject } from '@retikz/foundation';
import type { ZodType } from 'zod';

import type { TableCellContext } from '../model';

/** 单元格格式化器接收的只读输入 */
export type InputCellFormatter = Readonly<{
  /** 格式化前的原始 JSON 标量值 */
  value: IRDataScalarValue;
  /** 当前单元格的最小只读语义上下文 */
  context: TableCellContext;
}>;

/**
 * 单元格格式化器的扩展定义契约
 *
 * @template TOptions 经 `optionsSchema` 校验后传入 `format` 的 JSON 选项类型，默认为 `JsonObject`
 */
export type CellFormatterDefinition<TOptions extends JsonObject = JsonObject> = {
  /** 格式化器在注册表中的唯一名称 */
  name: string;
  /** 校验格式化器选项的运行时 schema */
  optionsSchema: ZodType<TOptions>;
  /**
   * 将单元格原始标量值转换为用于展示的标量值
   *
   * @param input 原始标量值与单元格上下文
   * @param options 经 `optionsSchema` 校验后的格式化选项
   * @returns 供后续呈现器消费的标量值
   */
  format: (input: InputCellFormatter, options: TOptions) => IRDataScalarValue;
};

/** 擦除选项泛型后的单元格格式化器定义，供注册表统一持有 */
export type AnyCellFormatterDefinition = Omit<CellFormatterDefinition, 'optionsSchema' | 'format'> & {
  /** 供异构注册表统一校验的选项 schema */
  optionsSchema: ZodType;
  /**
   * 运行时格式化函数，由注册表在 `optionsSchema` 校验后调用
   *
   * @param input 原始标量值与单元格上下文
   * @param options 经 `optionsSchema` 校验后的选项值
   * @returns 供后续呈现器消费的标量值
   */
  format: (input: InputCellFormatter, options: never) => IRDataScalarValue;
};
