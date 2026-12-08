import type { Lang } from '@/i18n';

/** 绘制入口与职责关系图的双语文案 */
export type DrawAnatomyCopy = Readonly<{
  draw: readonly [string, string];
  step: readonly [string, string];
  path: readonly [string, string];
  arrow: readonly [string, string];
  mark: readonly [string, string];
  label: readonly [string, string];
  expand: string;
}>;

export const drawAnatomyI18n: Record<Lang, DrawAnatomyCopy> = {
  zh: {
    draw: ['Draw · way 简写', '紧凑描述日常连线'],
    step: ['Step · 显式步骤', '多子路径与逐段控制'],
    path: ['Path · 统一路径', '共享路径语义与持久化 IR'],
    arrow: ['arrow · 箭头', '端点方向与造型'],
    mark: ['marks · 标记', '沿路径放置图元'],
    label: ['label · 标签', '边上文字与断口'],
    expand: '展开',
  },
  en: {
    draw: ['Draw · way shorthand', 'compact everyday routes'],
    step: ['Step · Explicit actions', 'subpaths & per-step control'],
    path: ['Path · Unified model', 'shared semantics & IR'],
    arrow: ['arrow · Arrows', 'endpoint direction & shape'],
    mark: ['marks · Marks', 'along-path shapes'],
    label: ['label · Labels', 'text & stroke gaps'],
    expand: 'expand',
  },
};
