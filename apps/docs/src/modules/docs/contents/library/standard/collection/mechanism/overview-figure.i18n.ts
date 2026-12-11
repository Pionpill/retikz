import type { Lang } from '@/i18n';

/** 图示双语文案 */
export const overviewFigureI18n: Record<Lang, Array<readonly [string, string]>> = {
  zh: [
    ['集合输入', 'items / entries / data / skeleton'],
    ['解析与补全', '合并继承与单格默认'],
    ['自然测量', '探测内容需求并保留结果'],
    ['分配尺寸与位置', '按集合规则汇总轨道'],
    ['回放内容与装饰', '复用探测结果并加裁切'],
    ['编译输出', 'children + allocationBounds'],
  ],
  en: [
    ['Collection input', 'items / entries / data / skeleton'],
    ['Resolve settings', 'merge defaults & inheritance'],
    ['Measure naturally', 'probe needs & retain result'],
    ['Size and position', 'aggregate tracks per family'],
    ['Replay & decorate', 'reuse probes & apply clip'],
    ['Compile output', 'children + allocationBounds'],
  ],
};
