import type { Lang } from '@/i18n';

/** Ribbon 编译流程图的双语文案 */
export const ribbonCompileFlowI18n = {
  zh: {
    groupCaption: '按 mode 分流',
    parse: ['解析 Path', 'Core · kind 查找与校验'],
    options: ['选项归一化', 'resolveRibbonOptions'],
    centerline: ['centerline', '采样、轮廓、端帽与标签'],
    boundary: ['boundary', '反转并闭合上下边界'],
    host: ['Core Host 与注册表', 'materializePath / profile / cap'],
    wrap: ['统一输出', 'Core · wrapOutput / bounds'],
    render: ['后端绘制', 'Scene Path → SVG / Canvas'],
  },
  en: {
    groupCaption: 'Branch by mode',
    parse: ['Parse Path', 'Core · kind lookup & schema'],
    options: ['Normalize options', 'resolveRibbonOptions'],
    centerline: ['centerline', 'Sample, outline, caps & labels'],
    boundary: ['boundary', 'Reverse & close sides'],
    host: ['Core host & registries', 'materializePath / profile / cap'],
    wrap: ['Wrap output', 'Core · wrapOutput / bounds'],
    render: ['Render', 'Scene Path → SVG / Canvas'],
  },
} as const satisfies Record<
  Lang,
  {
    groupCaption: string;
    parse: readonly [string, string];
    options: readonly [string, string];
    centerline: readonly [string, string];
    boundary: readonly [string, string];
    host: readonly [string, string];
    wrap: readonly [string, string];
    render: readonly [string, string];
  }
>;
