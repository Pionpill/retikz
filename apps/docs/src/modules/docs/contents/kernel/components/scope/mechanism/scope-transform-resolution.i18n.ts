import type { Lang } from '@/i18n';

export const scopeTransformResolutionI18n = {
  zh: {
    known: ['直接使用已知中心', '原点或显式坐标'],
    bounds: ['从固有包络取点', '子布局完成后读取锚点'],
    own: ['应用自身变换', 'transforms · 缩放 / 旋转'],
    position: ['计算最终平移', 'target − 变换后 selfAnchor'],
  },
  en: {
    known: ['Use known center', 'Origin or explicit coordinates'],
    bounds: ['Read intrinsic envelope', 'Anchor after child layout'],
    own: ['Apply own transforms', 'transforms · scale / rotate'],
    position: ['Compute final translation', 'target − transformed selfAnchor'],
  },
} satisfies Record<Lang, Record<'known' | 'bounds' | 'own' | 'position', readonly [string, string]>>;
