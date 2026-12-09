import type { Lang } from '@/i18n';

export const rectangleLoweringFlowI18n = {
  zh: {
    directForm: ['corner1 + corner2', '直接透传任意 Target'],
    computedForm: ['center / side / corner1 + size', '仅接受字面量 [x, y]'],
    cornerCalc: ['计算两个对角', '展开为 from / to 坐标'],
    rectStep: ['rectangle Step', '解析对角并限制 cornerRadius'],
    closedPath: ['闭合 Core Path', '生成独立闭合子路径'],
  },
  en: {
    directForm: ['corner1 + corner2', 'passes any Target directly'],
    computedForm: ['center / side / corner1 + size', 'literal [x, y] coordinates'],
    cornerCalc: ['Compute corners', 'derive from / to points'],
    rectStep: ['rectangle Step', 'resolve corners & clamp radius'],
    closedPath: ['Closed Core Path', 'emits closed rectangle subpath'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
