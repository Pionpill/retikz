import type { ValueOf } from '@retikz/foundation';

import type { WeaveEntry } from '../shared';

/** 候选执行的就绪边界，局部布局与世界投影分别完成 */
export const WeaveTaskPhase = {
  Prepare: 'prepare',
  Compile: 'compile',
  Project: 'project',
  Output: 'output',
} as const;

export type WeaveTaskPhase = ValueOf<typeof WeaveTaskPhase>;

/** 稳定条目加就绪阶段，不以会随结构修改变化的声明路径作为身份 */
export type WeaveTaskAddress =
  | { entry: WeaveEntry; phase: typeof WeaveTaskPhase.Output }
  | { entry: Extract<WeaveEntry, { type: 'node' | 'coordinate' | 'path' }>; phase: typeof WeaveTaskPhase.Compile }
  | { entry: Extract<WeaveEntry, { type: 'scope' | 'composite' }>; phase: typeof WeaveTaskPhase.Prepare }
  | { entry: Extract<WeaveEntry, { type: 'scope' }>; phase: typeof WeaveTaskPhase.Project };

/** 只在本批存活的执行记录，不保存领域产物或逐条目回调 */
export type WeaveTaskRecord = {
  /** 关联稳定身份与该元素支持的阶段 */
  readonly address: WeaveTaskAddress;
  /** 完成前的重复通知仅归并，不重复调用领域计算 */
  state: 'pending' | 'running' | 'complete';
};

/** 构造条目准备或编译阶段的任务地址 */
export const prepareTaskAddress = (entry: WeaveEntry): WeaveTaskAddress => {
  switch (entry.type) {
    case 'scope':
      return { entry, phase: WeaveTaskPhase.Prepare };
    case 'composite':
      return { entry, phase: WeaveTaskPhase.Prepare };
    case 'path':
      return { entry, phase: WeaveTaskPhase.Compile };
    default:
      return { entry, phase: WeaveTaskPhase.Compile };
  }
};

/** 构造条目输出阶段的任务地址 */
export const outputTaskAddress = (entry: WeaveEntry): WeaveTaskAddress => ({
  entry,
  phase: WeaveTaskPhase.Output,
});
