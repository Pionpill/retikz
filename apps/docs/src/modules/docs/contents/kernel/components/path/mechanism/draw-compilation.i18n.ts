import type { Lang } from '@/i18n';

/** 绘制编译链流程图的双语文案 */
export type DrawCompilationCopy = Readonly<{
  input: readonly [string, string];
  normalize: readonly [string, string];
  geometry: readonly [string, string];
  output: readonly [string, string];
}>;

export const drawCompilationI18n: Record<Lang, DrawCompilationCopy> = {
  zh: {
    input: ['作者输入', 'way 简写或显式 Step'],
    normalize: ['归一为 Source IR', 'parseWay 展开步骤'],
    geometry: ['解析引用与几何', 'PathCommand 与截断'],
    output: ['输出 Scene 图元', '路径、箭头、标记与标签'],
  },
  en: {
    input: ['Author input', 'way shorthand or Steps'],
    normalize: ['Normalize to IR', 'parseWay expands steps'],
    geometry: ['Resolve geometry', 'PathCommand & slicing'],
    output: ['Emit Scene primitives', 'path, arrows, marks, labels'],
  },
};
