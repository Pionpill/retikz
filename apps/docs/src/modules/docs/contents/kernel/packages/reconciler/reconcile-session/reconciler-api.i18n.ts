import type { Lang } from '@/i18n';

/** SceneReconciler 会话 API 契约 Block 图的多语言文本 */
export const reconcilerApiI18n: Record<
  Lang,
  {
    optDesc: string;
    clsDesc: string;
    resDesc: string;
  }
> = {
  zh: {
    optDesc: '执行模式、更新策略、单一目标与观测接线',
    clsDesc: '不依赖 DOM 的同步事务性场景会话管理器',
    resDesc: '按递增 revision 交付的已提交编译结果',
  },
  en: {
    optDesc: 'Mode, update strategy, single target & trace wiring',
    clsDesc: 'DOM-free synchronous transactional session manager',
    resDesc: 'Committed compilation result tagged with revision',
  },
};
