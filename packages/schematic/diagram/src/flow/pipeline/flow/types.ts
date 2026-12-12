import type { LayoutChildResult } from '@retikz/core';
import type { IRGraphEntity } from '@retikz/graph';
import type { BoundsInsets } from '@retikz/math';

import type { InputFlowLayoutComputation } from '../../contract';
import type { CanonicalFlowDiagram } from '../../resolve';

/** 单个 Flow 实体经 Graph 探测后的最终输入与布局结果 */
export type FlowLeafMeasurement = Readonly<{
  /** 应用容器宽度策略后的最终 Graph 实体 IR */
  graph: IRGraphEntity;
  /** 实体在原点处经布局探测得到的几何与重放结果 */
  probe: LayoutChildResult;
}>;

/** Flow 元素测量记录：实体保存探测结果，分组与布局容器保存正文内缩量 */
export type FlowElementMeasurement = FlowLeafMeasurement | Readonly<{ contentInsets: Readonly<BoundsInsets> }>;

/** 布局回调执行前汇总的完整测量快照 */
export type FlowMeasurement = Readonly<{
  /** 已解析的规范 Flow 流程图模型 */
  diagram: CanonicalFlowDiagram;
  /** 准备传入布局回调的已测量计算输入 */
  input: InputFlowLayoutComputation;
  /** 按元素 `id` 索引的实体探测与容器内缩记录 */
  elementMeasurements: ReadonlyMap<string, FlowElementMeasurement>;
}>;
