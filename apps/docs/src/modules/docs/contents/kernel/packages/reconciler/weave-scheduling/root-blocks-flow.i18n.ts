/** 32 项根输出分块组装流程图的双语标签 */
export const rootBlocksFlowI18n = {
  zh: {
    children: ['根 children 列表', '每 32 项切分为一块 outputBlocks'],
    block0: ['Block 0（0..31）· 干净', '直接复用预合并 primitives & bounds'],
    block1: ['Block 1（32..63）· 含变更', '仅重装本块，未变兄弟复用贡献'],
    block2: ['Block 2（64..95）· 干净', '直接复用预合并 primitives & bounds'],
    merge: ['拼接整图根输出', '全块缓存命中且无 zIndex 时跳过排序'],
    reuse: '复用',
    rebuild: '重建',
  },
  en: {
    children: ['Root children list', 'Partitioned into 32-entry outputBlocks'],
    block0: ['Block 0 (0..31) · Clean', 'Reuse pre-merged primitives & bounds'],
    block1: ['Block 1 (32..63) · Dirty', 'Rebuild chunk, reuse clean siblings'],
    block2: ['Block 2 (64..95) · Clean', 'Reuse pre-merged primitives & bounds'],
    merge: ['Concatenate root output', 'Skip zIndex sort when all blocks hit'],
    reuse: 'Reuse',
    rebuild: 'Rebuild',
  },
} as const;
