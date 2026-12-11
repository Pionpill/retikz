import type { Lang } from '@/i18n';

export const circleEllipseLoweringFlowI18n = {
  zh: {
    targetInput: ['center + radius / diameter', '保留 Target 引用'],
    literalInput: ['from / corners / box', '字面量 [x, y] 几何'],
    passTarget: ['透传 Target', '交由 Path 编译解析'],
    computeGeometry: ['计算中心与半径', '先归一化为字面量'],
    pathStep: ['Core Path + Step', 'circlePath / ellipsePath'],
    angles: ['angles + closed', '可选部分弧闭合模式'],
    output: ['轮廓几何', '完整圆 / 椭圆或弧段'],
  },
  en: {
    targetInput: ['center + radius / diameter', 'preserves Target ref'],
    literalInput: ['from / corners / box', 'literal [x, y] geometry'],
    passTarget: ['Pass Target through', 'resolved at Path compile'],
    computeGeometry: ['Compute center & radii', 'normalized in lowering'],
    pathStep: ['Core Path + Step', 'circlePath / ellipsePath'],
    angles: ['angles + closed', 'optional partial-arc closure'],
    output: ['Path geometry', 'full outline or partial arc'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
