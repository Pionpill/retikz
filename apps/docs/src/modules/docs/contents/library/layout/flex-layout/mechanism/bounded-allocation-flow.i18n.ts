import type { Lang } from '@/i18n';

/** 有界伸展与收缩循环流程图的双语文案 */
export const boundedAllocationFlowI18n = {
  zh: {
    free: ['计算余量', '扣除间距与基础尺寸'],
    share: ['按权重分配', 'grow 或 shrink × basis'],
    clamp: ['钳制并冻结', '命中 min / max 锁定'],
    again: ['还能继续？', '有余量且有未冻结项'],
    finish: ['分配结束', '保留未吸收余量'],
    updateFree: '更新余量',
    yes: '是',
    no: '否',
  },
  en: {
    free: ['Compute free space', 'Subtract gaps and bases'],
    share: ['Distribute', 'grow or shrink × basis'],
    clamp: ['Clamp and freeze', 'Lock at min / max'],
    again: ['Continue?', 'Space + unfrozen items'],
    finish: ['Finish allocation', 'Keep residual space'],
    updateFree: 'Update free',
    yes: 'Yes',
    no: 'No',
  },
} satisfies Record<
  Lang,
  {
    free: readonly [string, string];
    share: readonly [string, string];
    clamp: readonly [string, string];
    again: readonly [string, string];
    finish: readonly [string, string];
    updateFree: string;
    yes: string;
    no: string;
  }
>;
