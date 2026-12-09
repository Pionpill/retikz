import type { Lang } from '@/i18n';

/** 混合边界对照流程图的双语文案 */
export type BlendBoundaryCopy = Readonly<{
  currentGroup: string;
  isolatedGroup: string;
  a: readonly [string, string];
  b: readonly [string, string];
  buffer: readonly [string, string];
  group: readonly [string, string];
}>;

export const blendBoundaryI18n: Record<Lang, BlendBoundaryCopy> = {
  zh: {
    currentGroup: '当前：逐图元合成（外部背景持续参与）',
    isolatedGroup: '对照：隔离组（当前不提供）',
    a: ['绘制子图元 A', '与已有外部背景合成'],
    b: ['绘制子图元 B', '与包含 A 的背景合成'],
    buffer: ['独立背景绘制 A、B', '先得到组内合成结果'],
    group: ['合成整组结果', '再与外部背景合成'],
  },
  en: {
    currentGroup: 'Current: per-primitive compositing (backdrop participates)',
    isolatedGroup: 'Comparison: isolated group (not currently provided)',
    a: ['Draw child A', 'composite onto outside backdrop'],
    b: ['Draw child B', 'backdrop already includes A'],
    buffer: ['Draw A & B separately', 'into an isolated group result'],
    group: ['Composite group result', 'onto the outside backdrop'],
  },
};
