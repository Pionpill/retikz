import type { Lang } from '@/i18n';

/** 图案编译流程图的双语文案 */
export type PatternFlowCopy = Readonly<{
  spec: readonly [string, string];
  emit: readonly [string, string];
  registry: readonly [string, string];
  resource: readonly [string, string];
  render: readonly [string, string];
}>;

export const flowI18n: Record<Lang, PatternFlowCopy> = {
  zh: {
    spec: ['图案规格', 'shape / size / 线型'],
    emit: ['emit 重复单元', '输出局部可序列化图元'],
    registry: ['PatternRegistry', '查找内置或自定义定义'],
    resource: ['Scene 资源表', '同规格去重复用'],
    render: ['SVG / Canvas', '<pattern> 或离屏平铺'],
  },
  en: {
    spec: ['Pattern spec', 'shape, size & line style'],
    emit: ['Emit repeating tile', 'serializable local motif'],
    registry: ['PatternRegistry', 'built-in & custom defs'],
    resource: ['Scene resource', 'deduplicated per compile'],
    render: ['SVG / Canvas', '<pattern> or offscreen tile'],
  },
};
