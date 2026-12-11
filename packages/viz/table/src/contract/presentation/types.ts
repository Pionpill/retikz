import type { IRChild } from '@retikz/core';
import type { IRDataScalarValue } from '@retikz/data';
import type { JsonObject } from '@retikz/foundation';
import type { ZodType } from 'zod';

import type { IRTableCellAppearance } from '../../schemas';
import type { DeepReadonly } from '../../shared';
import type { TableCellContext } from '../model';

/** 单元格呈现器接收的只读输入 */
export type InputCellPresentation = Readonly<{
  /** 格式化前的原始标量值 */
  rawValue: IRDataScalarValue;
  /** 格式化后供展示的标量值 */
  value: IRDataScalarValue;
  /** 当前单元格的最小只读语义上下文 */
  context: TableCellContext;
  /** 呈现阶段与布局阶段共享的最终单元格外观 */
  appearance: DeepReadonly<IRTableCellAppearance>;
}>;

/**
 * 单元格呈现器的扩展定义契约
 *
 * @template TOptions 经 `optionsSchema` 校验后传入 `present` 的 JSON 选项类型，默认为 `JsonObject`
 */
export type CellPresentationDefinition<TOptions extends JsonObject = JsonObject> = {
  /** 呈现器在注册表中的唯一名称 */
  name: string;
  /** 校验呈现器选项的运行时 schema */
  optionsSchema: ZodType<TOptions>;
  /**
   * 将标量值转换为单元格局部坐标系下的 Core 子节点
   *
   * @param input 标量值、单元格上下文与最终外观
   * @param options 经 `optionsSchema` 校验后的呈现选项
   * @returns 在单元格局部坐标系中编写的 Core 子节点
   */
  present: (input: InputCellPresentation, options: TOptions) => IRChild;
};

/** 擦除选项泛型后的单元格呈现器定义，供注册表统一持有 */
export type AnyCellPresentationDefinition = Omit<CellPresentationDefinition, 'optionsSchema' | 'present'> & {
  /** 供异构注册表统一校验的选项 schema */
  optionsSchema: ZodType;
  /**
   * 运行时呈现函数，由注册表在 `optionsSchema` 校验后调用
   *
   * @param input 标量值、单元格上下文与最终外观
   * @param options 经 `optionsSchema` 校验后的选项值
   * @returns 在单元格局部坐标系中编写的 Core 子节点
   */
  present: (input: InputCellPresentation, options: never) => IRChild;
};
