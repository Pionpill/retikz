import type { IRChild } from '@retikz/core';

import type { AnyCellPresentationDefinition, InputCellPresentation } from '../../contract';
import { RetikzTableError } from '../../error';
import { requireCellPresentationDefinition } from '../../providers';
import type { IRTableCellContentStyle, IRTablePresentationRef } from '../../schemas';
import type { DeepReadonly } from '../../shared';
import { deepFreeze } from '../../shared';

const errorMessageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * 当单元格内容样式存在实际覆盖项时，使用单层匿名 Core Scope 包裹内容子节点
 *
 * @param child 单元格原始 Core 内容子节点
 * @param style 可选的单元格内容级联默认样式
 * @returns 包裹样式作用域后的 Core 子节点；样式为空或仅包含 `currentColor` 时直接返回原子节点
 */
export const applyTableCellContentStyle = (
  child: IRChild,
  style: DeepReadonly<IRTableCellContentStyle> | undefined,
): IRChild => {
  if (style === undefined || Object.keys(style).length === 0) return child;
  if (
    Object.keys(style).length === 1 &&
    Object.keys(style.defaults ?? {}).length === 1 &&
    Object.keys(style.defaults?.style ?? {}).length === 1 &&
    style.defaults?.style?.color === 'currentColor'
  ) {
    return child;
  }

  // 拷贝样式副本以解除只读投影并隔离作者侧对象
  const contentStyle = structuredClone(style) as IRTableCellContentStyle;

  return deepFreeze({ type: 'scope', ...contentStyle, children: [child] });
};

/**
 * 通过单元格呈现器注册表将格式化后的标量值转换为 Core 内容子节点
 *
 * @param input 标量值、单元格上下文与最终外观
 * @param presentation 目标呈现器引用及选项
 * @param registry 已解析的呈现器注册表
 * @returns 独立且递归冻结的 Core 内容子节点
 * @throws {RetikzTableError} 当呈现器未注册、选项校验失败或呈现器执行抛错时抛出
 */
export const presentCellValue = (
  input: InputCellPresentation,
  presentation: DeepReadonly<IRTablePresentationRef>,
  registry: ReadonlyMap<string, AnyCellPresentationDefinition>,
): IRChild => {
  const name = presentation.name;
  const cellLabel =
    input.context.cellId === undefined
      ? `${input.context.rowIndex}:${input.context.columnIndex}`
      : `"${input.context.cellId}"`;
  const prefix = `table: presentation "${name}" for cell ${cellLabel}`;

  try {
    const definition = requireCellPresentationDefinition(name, registry);
    const parsedOptions = deepFreeze(definition.optionsSchema.parse(presentation.options ?? {}));
    return deepFreeze(structuredClone(definition.present(input, parsedOptions as never)));
  } catch (error) {
    throw new RetikzTableError(`${prefix}: ${errorMessageOf(error)}`, { cause: error });
  }
};
