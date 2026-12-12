import type { output } from 'zod';

import type { CanonicalCell } from '../../_cell/resolve';
import type { IRChainConnection } from '../schema';
import type { ChainParallelLayoutSchema } from '../schema';

/** 已补齐所有默认值的链式串并联排布参数，包含主轴间距、分支间距、分支对齐方式、步骤对齐策略与短支路对齐方式 */
export type CanonicalChainLayout = output<typeof ChainParallelLayoutSchema>;

/** 已完成层级继承与默认值补齐的链式连接配置，供排布与连线生成阶段使用 */
export type CanonicalChainConnection = IRChainConnection & {
  /** 最终生效的连线路由方式（如 `'auto'`、`'straight'` 或折线类型） */
  route: NonNullable<IRChainConnection['route']>;
  /** 已合并父级配置并补齐默认描边与终点箭头的路径属性 */
  path: NonNullable<IRChainConnection['path']>;
};

/** 链式结构中已完成解析与层级继承的节点项，分为单个单元格与并行分支块两种形态 */
export type CanonicalChainItem =
  | {
      /** 节点判别字段，标识当前项为单个单元格 */
      kind: 'cell';

      /** 已完成默认样式与布局继承的规范化单元格 */
      cell: CanonicalCell;
    }
  | {
      /** 节点判别字段，标识当前项为并行分支块 */
      kind: 'parallel';
      /** 按交叉轴顺序排列的并行分支列表，每条分支内部为按顺序执行的节点序列 */
      branches: Array<Array<CanonicalChainItem>>;
      /** 当前并行块合并父级配置后的完整布局参数 */
      layout: CanonicalChainLayout;
      /** 当前并行块合并父级配置后的完整连线参数 */
      connection: CanonicalChainConnection;
    };

/** 链式复合组件规范化后的完整编译输入模型，保留串并联嵌套结构并补齐所有默认配置 */
export type CanonicalChain = {
  /** 保留串并联嵌套层次的已解析顶层步骤序列 */
  items: Array<CanonicalChainItem>;
  /** 根序列生效的完整布局参数 */
  layout: CanonicalChainLayout;
  /** 根序列生效的完整连接参数 */
  connection: CanonicalChainConnection;
  /** 链主轴在画布上的最终延展方向，支持向右或向下 */
  direction: 'right' | 'down';
};
