/** 题意按布局行为描述，不从被测 Schema 的 describe 或枚举自动生成答案。 */
export const distributionIntent = {
  start: '从起点紧靠排列，末端留空',
  end: '从末端紧靠排列，起点留空',
  center: '紧靠排列，整体居中',
  stretch: '把余量分给可拉伸的槽位本身',
  'space-between': '两端贴边，只在相邻槽位之间均分余量',
  'space-around': '每个槽位两侧分得同样空白，边界留白是内部间隔的一半',
  'space-evenly': '内部间隔和两端留白完全相等',
} as const;

export const alignmentIntent = {
  start: '贴起始边',
  end: '贴结束边',
  center: '居中而不拉伸',
  stretch: '拉伸到可用尺寸',
  'first-baseline': '对齐首行基线',
  'last-baseline': '对齐末行基线',
} as const;
