import type { FlowLayoutDefinition } from '../../contract';
import { layeredFlowLayoutDefinition } from './layered';

/** `@retikz/diagram` 内置的全部 Flow 布局定义集合 */
export const BUILTIN_FLOW_LAYOUT_DEFINITIONS: ReadonlyArray<FlowLayoutDefinition> = Object.freeze([
  layeredFlowLayoutDefinition,
]);
