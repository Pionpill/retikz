import type { Lang } from '@/i18n';

/** Coordinate 声明解析 Block 流程图的多语言文本 */
export const coordinateResolveI18n: Record<
  Lang,
  {
    irDesc: string;
    ctxDesc: string;
    rcDesc: string;
    rcBody: ReadonlyArray<string>;
    rcBodyFootnote: string;
    canonPosDesc: string;
  }
> = {
  zh: {
    irDesc: '稀疏坐标声明',
    ctxDesc: '解析期窄上下文',
    rcDesc: '确定坐标标识并补齐位置静态默认值',
    rcBody: [
      'direction → 补 distance ?? nodeDistance',
      'polar → 补 origin ?? [0, 0]（递归）',
      'offset / between → 递归整理内嵌目标',
      '[x, y] → 原样保留坐标对',
    ],
    rcBodyFootnote: '注: 位置补齐逻辑源自 resolvePosition',
    canonPosDesc: '已补齐静态默认值的位置联合',
  },
  en: {
    irDesc: 'Sparse coordinate IR',
    ctxDesc: 'Narrow resolve context',
    rcDesc: 'Normalize id and static position defaults',
    rcBody: [
      'direction → distance ?? nodeDistance',
      'polar → origin ?? [0, 0] (recursive)',
      'offset / between → normalize nested targets',
      '[x, y] → keep tuple untouched',
    ],
    rcBodyFootnote: 'Note: position logic from resolvePosition',
    canonPosDesc: 'Normalized position union',
  },
};
