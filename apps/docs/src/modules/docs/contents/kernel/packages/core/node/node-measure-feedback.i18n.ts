import type { Lang } from '@/i18n';

export type NodeMeasureFeedbackCopy = {
  entry: readonly [string, string];
  fastFrame: readonly [string, string];
  forward: readonly [string, string];
  guard: readonly [string, string];
  solverGroup: string;
  noReflow: readonly [string, string];
  solverOverflow: readonly [string, string];
  solverRatio: readonly [string, string];
  clamp: readonly [string, string];
  output: readonly [string, string];
};

export const nodeMeasureFeedbackI18n: Record<Lang, NodeMeasureFeedbackCopy> = {
  zh: {
    entry: ['入口判定', '宽约束 · 旋转 · 固有宽'],
    fastFrame: ['命中 prepared.frame', '直接按 contentWidthBudget 复用或补算 content，跳过外框求解'],
    forward: ['首次前向求值', '正文 → 形状外接 → 旋转宽'],
    guard: ['Provider 护栏', '异常包可恢复错 · 结果快照'],
    solverGroup: '超宽反馈重排（上限 32 轮）',
    noReflow: ['未超宽 / 命中 content', '直接采用初算结果'],
    solverOverflow: ['textOverflow 路径', '扫描二分 + 高度跳变断点'],
    solverRatio: ['常规折行路径', '按目标/实际宽比收缩预算'],
    clamp: ['定界校验', '超固定宽抛错 · 夹取 minSize'],
    output: ['{ content, frame }', '主体尺寸切片'],
  },
  en: {
    entry: ['Entry check', 'Width · rotate · intrinsic'],
    fastFrame: ['prepared.frame hit', 'Reuse or replay content with contentWidthBudget; skip solver'],
    forward: ['Initial forward', 'Text → circumscribe → rot W'],
    guard: ['Provider guard', 'Recoverable err · snapshot'],
    solverGroup: 'Bounded reflow (max 32)',
    noReflow: ['Fits / content hit', 'Keep initial candidate'],
    solverOverflow: ['textOverflow path', 'Scan, bisect & jump breaks'],
    solverRatio: ['Standard wrap path', 'Proportional budget shrink'],
    clamp: ['Clamp & guard', 'Throw fixed W · minSize'],
    output: ['{ content, frame }', 'Body layout slices'],
  },
};
