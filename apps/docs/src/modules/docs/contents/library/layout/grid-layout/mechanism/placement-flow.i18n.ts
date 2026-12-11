import type { Lang } from '@/i18n';

/** GridLayout 占位与轨道物化流程图双语文案 */
export const placementFlowI18n = {
  zh: {
    explicit: ['显式占位', '先保留指定区域'],
    explicitConfig: ['位置与重叠配置', 'start / span / overlap'],
    auto: ['单轴与自动搜索', '先定单轴，再按序找空位'],
    autoConfig: ['自动流向', 'autoFlow'],
    materialize: ['补齐隐式轨道', '生成真实参与轨道'],
    implicitConfig: ['隐式轨道模板', 'implicitRow / implicitColumn'],
    slots: ['形成完整轨道网格', '供后续双轴尺寸求解'],
  },
  en: {
    explicit: ['Explicit placement', 'Reserve fixed areas'],
    explicitConfig: ['Placement & overlap', 'start / span / overlap'],
    auto: ['Axis-locked & auto search', 'Locked axis first, then order'],
    autoConfig: ['Auto flow', 'autoFlow'],
    materialize: ['Materialize tracks', 'Create implicit tracks'],
    implicitConfig: ['Implicit templates', 'implicitRow / implicitColumn'],
    slots: ['Complete track grid', 'Ready for two-axis sizing'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
