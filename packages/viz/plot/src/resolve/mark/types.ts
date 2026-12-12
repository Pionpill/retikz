import type { AnyMarkDefinition } from '../../providers';
import type { IRPlotMark } from '../../schemas';

/** 图元领域解析器使用的内置行为定义表上下文 */
export type MarkResolveContext = {
  /** provider 层的内置图元行为定义 */
  registry: Readonly<Record<IRPlotMark['type'], AnyMarkDefinition>>;
};

/** 已与行为定义配对的图元操作 */
export type MarkOperationResolution = {
  /** 与 operation type 对应的 lowering definition */
  definition: AnyMarkDefinition;
  /** 已类型化的 JSON 图元操作 */
  operation: IRPlotMark;
};
