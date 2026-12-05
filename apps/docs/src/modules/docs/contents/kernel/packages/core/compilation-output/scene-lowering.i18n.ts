import type { Lang } from '@/i18n';

export const sceneLoweringI18n = {
  zh: {
    composite: ['Composite 领域组件', 'Plot · Table · Diagram · …'],
    core: ['Core 基础元素', 'Coordinate · Node · Path · Scope'],
    primitive: ['ScenePrimitive', 'Rect · Ellipse · Text · Path · Group'],
    render: ['渲染输出', 'SVG · Canvas · 自定义后端'],
    lower: '展开',
    compile: '编译',
    draw: '绘制',
  },
  en: {
    composite: ['Composite Components', 'Plot · Table · Diagram · …'],
    core: ['Core Base Elements', 'Coordinate · Node · Path · Scope'],
    primitive: ['ScenePrimitive', 'Rect · Ellipse · Text · Path · Group'],
    render: ['Rendered Output', 'SVG · Canvas · Custom Backends'],
    lower: 'expand',
    compile: 'compile',
    draw: 'render',
  },
} as const satisfies Record<
  Lang,
  {
    composite: readonly [string, string];
    core: readonly [string, string];
    primitive: readonly [string, string];
    render: readonly [string, string];
    lower: string;
    compile: string;
    draw: string;
  }
>;
