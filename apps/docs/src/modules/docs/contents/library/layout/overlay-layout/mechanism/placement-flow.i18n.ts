import type { Lang } from '@/i18n';

/** OverlayLayout 槽位求解、对齐与回放裁切流程图双语文案 */
export const placementFlowI18n = {
  zh: {
    chooseMode: ['选择参照模式', '内容区或局部坐标'],
    resolveSlot: ['求解子项槽位', '内容槽位或锚定槽位'],
    placementMode: ['aligned / positioned', 'positioned 含 at / anchor / offset'],
    alignOffset: ['槽位对齐与平移', 'aligned 在对齐后叠加 offset'],
    replayClip: ['回放与裁切', '不改写槽位与占用'],
    overflowPolicy: ['overflow 策略', 'visible / clip'],
  },
  en: {
    chooseMode: ['Choose reference', 'Content box or local point'],
    resolveSlot: ['Resolve item slot', 'Content or anchored slot'],
    placementMode: ['aligned / positioned', 'positioned folds at / anchor / offset'],
    alignOffset: ['Align & translate', 'aligned adds offset after align'],
    replayClip: ['Replay & clip', 'Slot remains unchanged'],
    overflowPolicy: ['overflow policy', 'visible / clip'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
