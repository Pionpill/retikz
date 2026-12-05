import type { Lang } from '@/i18n';

/** evaluateBetweenWorld 世界插值与局部投影几何示意图的多语言文本 */
export const coordinateBetweenI18n: Record<
  Lang,
  {
    worldTitle: string;
    localTitle: string;
    startLabel: string;
    endLabel: string;
    worldPt: string;
    lerpNote: string;
    toLocalLabel: string;
    localPt: string;
    localNote: string;
  }
> = {
  zh: {
    worldTitle: '1. 世界空间插值（evaluatePositionTargetWorld）',
    localTitle: '2. 投影到当前 Scope 局部空间',
    startLabel: 'start (A.right)',
    endLabel: 'end (B.left)',
    worldPt: 'worldPoint',
    lerpNote: 'lerp(start, end, 0.5)',
    toLocalLabel: 'toLocal',
    localPt: 'localPoint',
    localNote: 'CompiledCoordinate.position',
  },
  en: {
    worldTitle: '1. World-space interpolation (evaluatePositionTargetWorld)',
    localTitle: '2. Project into enclosing Scope',
    startLabel: 'start (A.right)',
    endLabel: 'end (B.left)',
    worldPt: 'worldPoint',
    lerpNote: 'lerp(start, end, 0.5)',
    toLocalLabel: 'toLocal',
    localPt: 'localPoint',
    localNote: 'CompiledCoordinate.position',
  },
};
