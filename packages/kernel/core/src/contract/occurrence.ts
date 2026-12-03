import type { PropertyPath, ValueOf } from '@retikz/foundation';
import { comparePropertyPaths } from '@retikz/foundation';

/** 编译展开路径中各阶段节点的类别 */
export const CompileExpansionKind = {
  /** 组件输出列表中的子项序号 */
  Output: 'output',
  /** 布局试算结果中的子项序号 */
  Probe: 'probe',
  /** 重放结果中的子项序号 */
  Replay: 'replay',
  /** 生成作用域中的子项序号 */
  ScopeChild: 'scopeChild',
} as const;

/** 编译展开路径阶段类别取值 */
export type CompileExpansionKind = ValueOf<typeof CompileExpansionKind>;

/** 编译展开过程中相对原始 IR 节点的结构化路径段 */
export type CompileExpansionSegment = Readonly<{
  /** 展开阶段类别 */
  kind: CompileExpansionKind;
  /** 同类输出中的稳定序号 */
  index: number;
}>;

/** 同一次编译内唯一标识某个展开实例的位置定位符 */
export type CompileOccurrenceLocator = Readonly<{
  /** 最近的原始输入 IR 节点路径 */
  sourcePath: PropertyPath;
  /** 从原始 IR 节点到展开产物的结构化索引链 */
  expansionPath: ReadonlyArray<CompileExpansionSegment>;
}>;

/** 按字典序比较索引链，前缀相同时较短的链排在前面 */
const compareIndexes = (left: ReadonlyArray<number>, right: ReadonlyArray<number>): number => {
  const sharedLength = Math.min(left.length, right.length);

  for (let index = 0; index < sharedLength; index += 1) {
    const difference = left[index] - right[index];
    if (difference !== 0) return difference;
  }

  return left.length - right.length;
};

/**
 * 按逻辑树先序顺序比较两个编译实例定位符
 * @param left 左侧定位符
 * @param right 右侧定位符
 * @returns 负数表示 `left` 靠前，0 表示相等，正数表示 `right` 靠前
 */
export const compareCompileOccurrences = (left: CompileOccurrenceLocator, right: CompileOccurrenceLocator): number => {
  const sourceDifference = comparePropertyPaths(left.sourcePath, right.sourcePath);
  if (sourceDifference !== 0) return sourceDifference;

  return compareIndexes(
    left.expansionPath.map(segment => segment.index),
    right.expansionPath.map(segment => segment.index),
  );
};
