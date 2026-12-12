import type { CanonicalChainConnection, CanonicalChainLayout } from './resolve';
import type { ChainBlock, ChainCellPlacement, MeasuredChainItem } from './types';

/**
 * 原地平移布局块内所有单元格的坐标，以保持连接端点与出入口对象引用同步更新
 * @param block 待平移的布局块
 * @param x 沿链主轴方向的平移偏移量
 * @param y 沿链交叉轴方向的平移偏移量
 */
const moveBlock = (block: ChainBlock, x: number, y: number) => {
  for (const cell of block.cells) {
    cell.x += x;
    cell.y += y;
  }
};

/**
 * 将一组串联布局块沿链主轴依次排布，并生成相邻块之间的连接关系
 * @description 各块按自身对齐基线对齐到同一轴线；当传入共享步骤轨道 `tracks` 时，各块会在对应轨道内居中并跳过前置偏移轨道。相邻块若有一侧为并行块，则会优先采用该并行块的间距与连接配置，并在通道中点计算自动路由折点比例
 * @param blocks 按执行顺序排列的子布局块列表
 * @param layout 当前序列生效的规范化布局配置
 * @param connection 当前序列生效的规范化连接配置
 * @param tracks 并行块启用 `'steps'` 步骤对齐时共享的各列轨道宽度
 * @param offset 短分支在共享步骤轨道中的起始轨道下标，默认为 `0`
 * @param trackGaps 共享步骤轨道相邻列之间的统一间距列表
 * @returns 合并后的串联布局块，其顶边已归零且出入口继承自首尾子块
 */
const layoutChainSequence = (
  blocks: Array<ChainBlock>,
  layout: CanonicalChainLayout,
  connection: CanonicalChainConnection,
  tracks?: Array<number>,
  offset = 0,
  trackGaps?: Array<number>,
): ChainBlock => {
  let x = 0,
    minY = 0,
    maxY = 0;
  const cells: Array<ChainCellPlacement> = [],
    connections: ChainBlock['connections'] = [];
  if (tracks) for (let i = 0; i < offset; i++) x += tracks[i] + (trackGaps?.[i] ?? layout.gap);

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const previous = i > 0 ? blocks[i - 1] : undefined;
    const gap =
      trackGaps?.[i + offset - 1] ?? block.parallel?.layout.gap ?? previous?.parallel?.layout.gap ?? layout.gap;
    if (i > 0) x += gap;

    const slot = tracks?.[i + offset] ?? block.width;
    const start = x + (slot - block.width) / 2;
    moveBlock(block, start, -block.baseline);
    minY = Math.min(minY, -block.baseline);
    maxY = Math.max(maxY, block.height - block.baseline);

    if (previous) {
      const options = block.parallel?.connection ?? previous.parallel?.connection ?? connection;

      for (const from of previous.exits)
        for (const to of block.entries) {
          const rail = block.parallel ? start - gap / 2 : previous.parallel ? x - gap / 2 : undefined;
          const autoFraction =
            options.route === 'auto' && rail !== undefined
              ? (rail - from.x - from.width / 2) / (to.x + to.width / 2 - from.x - from.width / 2)
              : undefined;

          connections.push({ from, to, options, autoFraction });
        }
    }

    cells.push(...block.cells);
    connections.push(...block.connections);
    x += slot;
  }

  const result: ChainBlock = {
    width: x,
    height: maxY - minY,
    baseline: -minY,
    cells,
    connections,
    entries: blocks[0]?.entries ?? [],
    exits: blocks.at(-1)?.exits ?? [],
  };
  moveBlock(result, 0, -minY);

  return result;
};

/**
 * 将多条并行分支沿交叉轴依次堆叠为单个并行布局块
 * @description 当 `layout.spacing` 为 `'steps'` 时，会先汇总所有分支在同一步骤轨道上的最大宽度与间距以实现列对齐；为 `'independent'` 时各分支独立排布并按 `layout.justify` 对齐总宽。最终结合 `layout.branchAlign` 与前置块高度确定整块的对齐基线
 * @param branches 各并行分支对应的已构建子布局块二维数组
 * @param layout 当前并行块的规范化布局配置
 * @param connection 当前并行块的规范化连接配置
 * @param parentHeight 紧邻当前并行块之前的串联块交叉轴高度，用于 `'start'` 与 `'end'` 基线对齐计算
 * @returns 包含全部分支单元格、连接、聚合出入口及并行配置的布局块
 */
const layoutChainParallel = (
  branches: Array<Array<ChainBlock>>,
  layout: CanonicalChainLayout,
  connection: CanonicalChainConnection,
  parentHeight: number,
): ChainBlock => {
  // 根据短支路对齐策略计算当前分支在共享步骤轨道中的起始轨道下标
  const computeTrackOffset = (count: number, total: number, justify: CanonicalChainLayout['justify']) =>
    justify === 'end' ? total - count : justify === 'center' ? Math.floor((total - count) / 2) : 0;

  const count = branches.reduce((maximum, branch) => Math.max(maximum, branch.length), 0);
  const tracks = layout.spacing === 'steps' ? Array<number>(count).fill(0) : undefined;
  if (tracks)
    for (const branch of branches) {
      const offset = computeTrackOffset(branch.length, count, layout.justify);
      branch.forEach((block, i) => {
        tracks[offset + i] = Math.max(tracks[offset + i], block.width);
      });
    }

  const trackGaps = Array<number>(Math.max(0, count - 1)).fill(0);
  if (tracks)
    for (const branch of branches) {
      const offset = computeTrackOffset(branch.length, count, layout.justify);

      for (let i = 1; i < branch.length; i++)
        trackGaps[offset + i - 1] = Math.max(
          trackGaps[offset + i - 1],
          branch[i].parallel?.layout.gap ?? branch[i - 1].parallel?.layout.gap ?? layout.gap,
        );
    }

  const sequences = branches.map(branch =>
    layoutChainSequence(
      branch,
      layout,
      connection,
      tracks,
      computeTrackOffset(branch.length, count, layout.justify),
      tracks ? trackGaps : undefined,
    ),
  );
  const width = sequences.reduce((maximum, branch) => Math.max(maximum, branch.width), 0);
  let y = 0;
  const cells: Array<ChainCellPlacement> = [],
    connections: ChainBlock['connections'] = [],
    entries: Array<ChainCellPlacement> = [],
    exits: Array<ChainCellPlacement> = [],
    baselines: Array<number> = [];

  for (const branch of sequences) {
    const x = tracks
      ? 0
      : layout.justify === 'end'
        ? width - branch.width
        : layout.justify === 'center'
          ? (width - branch.width) / 2
          : 0;
    baselines.push(y + branch.baseline);
    moveBlock(branch, x, y);
    cells.push(...branch.cells);
    connections.push(...branch.connections);
    entries.push(...branch.entries);
    exits.push(...branch.exits);
    y += branch.height + layout.branchGap;
  }

  const height = y - layout.branchGap;
  const align = layout.branchAlign;
  const baseline =
    typeof align === 'object'
      ? baselines[align.branch]
      : align === 'start'
        ? parentHeight / 2
        : align === 'end'
          ? height - parentHeight / 2
          : height / 2;

  return { width, height, baseline, cells, connections, entries, exits, parallel: { layout, connection } };
};

/**
 * 将已测量的链式节点树递归排布为链主轴坐标系中的完整布局块
 * @description 排布阶段统一在水平主轴坐标系中计算位置、基线与连接关系；当链方向为向下（`down` 为 `true`）时，会先对每个单元格交换宽高参与计算，待调用方在排布结束后再将坐标与尺寸映射回画布坐标系
 * @param items 已完成内容测量的顶层链节点列表
 * @param layout 根序列的规范化布局配置
 * @param connection 根序列的规范化连接配置
 * @param down 链的主轴方向是否为向下排列
 * @returns 包含全部单元格坐标、连接关系与整体主轴/交叉轴尺寸的根布局块
 */
export const layoutChainItems = (
  items: Array<MeasuredChainItem>,
  layout: CanonicalChainLayout,
  connection: CanonicalChainConnection,
  down: boolean,
): ChainBlock => {
  const buildBlocks = (branchItems: Array<MeasuredChainItem>): Array<ChainBlock> => {
    const blocks: Array<ChainBlock> = [];
    for (const item of branchItems) {
      if (item.kind === 'cell') {
        const cell: ChainCellPlacement = {
          measured: item.measured,
          x: 0,
          y: 0,
          width: down ? item.measured.height : item.measured.width,
          height: down ? item.measured.width : item.measured.height,
        };
        blocks.push({
          width: cell.width,
          height: cell.height,
          baseline: cell.height / 2,
          cells: [cell],
          connections: [],
          entries: [cell],
          exits: [cell],
        });
      } else {
        blocks.push(
          layoutChainParallel(item.branches.map(buildBlocks), item.layout, item.connection, blocks.at(-1)!.height),
        );
      }
    }
    return blocks;
  };
  return layoutChainSequence(buildBlocks(items), layout, connection);
};
