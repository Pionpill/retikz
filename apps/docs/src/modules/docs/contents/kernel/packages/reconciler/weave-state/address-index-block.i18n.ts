import type { Lang } from '@/i18n';

/** WeaveAddressIndex 契约 Block 图的双语描述 */
export const addressIndexBlockI18n: Record<
  Lang,
  {
    lookupDesc: string;
    indexDesc: string;
    nameDesc: string;
  }
> = {
  zh: {
    lookupDesc: '可分叉持久化 AVL 映射，写入只复制搜索路径',
    indexDesc: '派生地址与名称索引，结构变动时局部后缀刷新',
    nameDesc: '按声明顺序与局部命名空间解析名称可见性',
  },
  en: {
    lookupDesc: 'Forkable persistent AVL map (copy-on-write path)',
    indexDesc: 'Derived path & name index with suffix-only refresh',
    nameDesc: 'Resolves name visibility by declaration order & scope',
  },
};
