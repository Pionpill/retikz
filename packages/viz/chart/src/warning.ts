import type { ValueOf } from '@retikz/foundation';

/** Chart 包公开的编译告警码 */
export const ChartWarningCode = {
  /** 声明了 `override: true` 的图元在当前配方中没有对应的内建语义图元组 */
  MarkOverrideTargetNotFound: 'CHART_MARK_OVERRIDE_TARGET_NOT_FOUND',
} as const;

/** Chart 包公开的编译告警码取值 */
export type ChartWarningCode = ValueOf<typeof ChartWarningCode>;
