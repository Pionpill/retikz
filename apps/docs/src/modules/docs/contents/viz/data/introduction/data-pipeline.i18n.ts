import type { Lang } from '@/i18n';

/** 简介页数据流转图的双语文案 */
export const dataPipelineI18n: Record<
  Lang,
  {
    rules: Readonly<{ title: string; detail: string }>;
    extensions: Readonly<{ title: string; detail: string }>;
    raw: Readonly<{ title: string; detail: string }>;
    prepare: Readonly<{ title: string; detail: string }>;
    result: Readonly<{ title: string; detail: string }>;
    consumers: Readonly<{ title: string; detail: string }>;
    scalar: Readonly<{ title: string; detail: string }>;
    scale: Readonly<{ title: string; detail: string }>;
    declare: string;
    extend: string;
    input: string;
    output: string;
    handoff: string;
    map: string;
  }
> = {
  zh: {
    rules: { title: 'JSON 规则', detail: '字段模型 · 格式 · 变换' },
    extensions: { title: '运行时扩展', detail: '自定义定义 · 外部引擎' },
    raw: { title: '原始数据', detail: '接口 · 文件 · 嵌套对象' },
    prepare: { title: '解析与变换', detail: '类型归一 · 校验 · 汇总' },
    result: { title: '规范化结果', detail: '标准行 · 字段模型 · 溯源' },
    consumers: { title: '下游消费', detail: 'Plot · Table · 业务代码' },
    scalar: { title: '单个标量值', detail: '数值 · 日期 · 类别' },
    scale: { title: '独立比例尺', detail: '直接映射到目标范围' },
    declare: '声明规则',
    extend: '按需扩展',
    input: '运行时传入',
    output: '产出',
    handoff: '交付',
    map: '独立映射',
  },
  en: {
    rules: { title: 'JSON rules', detail: 'model · format · transforms' },
    extensions: { title: 'Runtime extensions', detail: 'custom defs · external engine' },
    raw: { title: 'Raw rows', detail: 'APIs · files · nested objects' },
    prepare: { title: 'Parse & transform', detail: 'coerce · validate · aggregate' },
    result: { title: 'Prepared result', detail: 'canonical rows · model · lineage' },
    consumers: { title: 'Consumers', detail: 'Plot · Table · app logic' },
    scalar: { title: 'Single values', detail: 'numbers · dates · categories' },
    scale: { title: 'Standalone scale', detail: 'direct value mapping' },
    declare: 'declare',
    extend: 'extend',
    input: 'pass at runtime',
    output: 'produce',
    handoff: 'consume',
    map: 'map directly',
  },
};
