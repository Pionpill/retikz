import { literal, strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** 元素的计算参与及指针命中策略，两者独立 */
export const ElementParticipationSchema = strictObject({
  paintOnly: literal(true).optional().describe('Draw without publishing names or layout contributions.'),
  pointerEvents: literal('none').optional().describe('Disable pointer targeting without changing layout.'),
});

/** 各类可绘制及容器元素共用的顶层参与策略 */
export type IRElementParticipation = ZodInfer<typeof ElementParticipationSchema>;
