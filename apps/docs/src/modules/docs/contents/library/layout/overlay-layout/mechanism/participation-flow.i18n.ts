import type { Lang } from '@/i18n';

/** OverlayLayout 尺寸参与与最终放置流程图双语文案 */
export const participationFlowI18n = {
  zh: {
    measureAll: ['测量全部子项', 'minimum / natural'],
    filterContributions: ['筛选尺寸贡献', '仅 include 参与'],
    resolveContainer: ['确定容器尺寸', '内容区与分配边界'],
    sizePolicy: ['size 策略', 'content / fixed / fill'],
    excludeBypass: ['exclude 子项', '跳过固有尺寸，直接进入放置'],
    placeAll: ['放置全部子项', '全部进入输出与绘制'],
  },
  en: {
    measureAll: ['Measure all items', 'minimum / natural'],
    filterContributions: ['Filter contributions', 'include items only'],
    resolveContainer: ['Resolve container', 'Content box & bounds'],
    sizePolicy: ['size policy', 'content / fixed / fill'],
    excludeBypass: ['exclude items', 'Skip sizing, go to placement'],
    placeAll: ['Place all items', 'All items placed & painted'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
