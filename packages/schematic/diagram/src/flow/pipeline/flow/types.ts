import type { LayoutChildResult } from '@retikz/core';
import type { IRGraphEntity } from '@retikz/graph';
import type { BoundsInsets } from '@retikz/math';

import type { InputFlowLayoutComputation } from '../../contract';
import type { CanonicalFlowDiagram } from '../../resolve';

/** Flow leaf 的真实 Graph probe 与布局输入 */
export type FlowLeafMeasurement = Readonly<{
  /** 已投影 Flow 宽度策略后的最终 Graph Source */
  graph: IRGraphEntity;
  /** 真实 Graph 几何的布局探测与重放结果 */
  probe: LayoutChildResult;
}>;

/** 最终叶子测量或容器的内容内缩 */
export type FlowElementMeasurement = FlowLeafMeasurement | Readonly<{ contentInsets: Readonly<BoundsInsets> }>;

/** 一次 Flow layout callback 前的完整测量结果 */
export type FlowMeasurement = Readonly<{
  /** 本次布局对应的完整已解析图示 */
  diagram: CanonicalFlowDiagram;
  /** 交给 Flow layout provider 的测量后输入 */
  input: InputFlowLayoutComputation;
  /** 以作者元素身份索引的真实测量记录 */
  elementMeasurements: ReadonlyMap<string, FlowElementMeasurement>;
}>;
