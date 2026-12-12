import { pathClipProvider } from '@retikz/extension';
import type { PropertyPath } from '@retikz/foundation';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';
import { blockProviders, createBlock, createBlockBuilders, mapBlockChildren } from '@retikz/standard/block';
import type { BlockPart } from '@retikz/standard/block';
import { RetikzStandardError, RetikzStandardErrorCode, surfaceProvider } from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputChild, InputEmbedAdapter } from '@retikz/vanilla';

/**
 * 将通用结构块（`BlockPart`）输入下沉为 Standard Block 持久化节点的 Vanilla 嵌入适配器
 * @description 下沉时会遍历结构块各容器槽位中的 Vanilla 子图元，委托场景上下文的 `normalizeChildren` 统一归一化为 Core IR，
 * 回填各槽位内容并将嵌套运行时输入路径还原到对应属性位置，同时汇总 Block、Surface、Flex/Grid 布局与路径裁剪所需的 provider 依赖。
 * 当调用上下文缺少 `normalizeChildren` 时，会抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 */
export const blockInputEmbedAdapter: InputEmbedAdapter<BlockPart<InputChild>> = {
  kind: 'standard.block',
  /**
   * 将单个 Block 部件及其槽位内的 Vanilla 子图元下沉为 Standard Block 节点与依赖集合
   * @param part 待下沉的 Block 结构部件，可包含嵌套的 Vanilla 子图元
   * @param context 宿主场景归一化上下文，必须提供 `normalizeChildren` 用于递归转换槽位子内容
   * @returns 包含持久化 Block 节点、合并后的 provider 依赖、重映射后的运行时输入绑定与作者位置的结果
   * @throws 当 `context.normalizeChildren` 未提供时抛出 `RetikzStandardError`（错误码 `AuthoringInvalid`）
   */
  lower(part, context) {
    if (!context.normalizeChildren) {
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: 'Block requires scene child normalization.',
        details: { type: part.type },
      });
    }

    const children: Array<InputChild> = [];
    const paths: Array<PropertyPath> = [];
    const slots = mapBlockChildren(part, (child, path) => {
      paths.push(path);
      return children.push(child) - 1;
    });

    const normalized = context.normalizeChildren(children);
    const node = createBlock(mapBlockChildren(slots, index => normalized.children[index]));

    return {
      node,
      providerDependencies: {
        roots: [...blockProviders.map(provider => provider.key), ...normalized.providerDependencies.roots],
        providers: [
          ...blockProviders,
          surfaceProvider,
          flexLayoutProvider,
          gridLayoutProvider,
          pathClipProvider,
          ...normalized.providerDependencies.providers,
        ],
      },
      runtimeInputs: normalized.runtimeInputs?.map(binding => ({
        ...binding,
        path: [...paths[Number(binding.path[0])], ...binding.path.slice(1)],
      })),
      authoringSites: normalized.authoringSites,
    };
  },
};

const builders = createBlockBuilders((props: BlockPart<InputChild>) =>
  embed({ adapter: blockInputEmbedAdapter, props, id: props.id }),
);

/** 创建结构块根容器的 Vanilla 嵌入节点，用于组合头部、内容区、分区或底部并承载外框、布局与子图元 */
export const block = builders.block;

/** 创建结构块头部区域的 Vanilla 嵌入节点，用于承载主标题、辅助说明或自定义头部子图元 */
export const blockHeader = builders.blockHeader;

/** 创建结构块主体内容区域的 Vanilla 嵌入节点，用于在块内组织分区、字段行或任意子图元 */
export const blockContent = builders.blockContent;

/** 创建结构块底部区域的 Vanilla 嵌入节点，用于放置脚注、状态摘要或底部补充子图元 */
export const blockFooter = builders.blockFooter;

/** 创建结构块主标题的 Vanilla 嵌入节点，通常置于 `blockHeader` 内展示实体的核心名称 */
export const blockTitle = builders.blockTitle;

/** 创建结构块辅助说明文本的 Vanilla 嵌入节点，通常置于 `blockHeader` 内补充摘要或副标题 */
export const blockDescription = builders.blockDescription;

/** 创建结构块分组分区的 Vanilla 嵌入节点，支持可选标题、脚注、字段排布方向以及内部字段或子图元 */
export const blockSection = builders.blockSection;

/** 创建结构块键值字段行的 Vanilla 嵌入节点，用于展示带可选标签与值的结构化条目并支持通过 `id` 建立连线 */
export const blockField = builders.blockField;

/** 创建输入预设分区的 Vanilla 嵌入节点，默认标题为 `'Input'`，可通过选项覆盖标题及分区配置 */
export const blockInputSection = builders.blockInputSection;

/** 创建输出预设分区的 Vanilla 嵌入节点，默认标题为 `'Output'`，可通过选项覆盖标题及分区配置 */
export const blockOutputSection = builders.blockOutputSection;

/** 创建逻辑预设分区的 Vanilla 嵌入节点，默认标题为 `'Logic'`，可通过选项覆盖标题及分区配置 */
export const blockLogicSection = builders.blockLogicSection;

/** 创建构造函数预设分区的 Vanilla 嵌入节点，默认标题为 `'Constructor'` 且字段排布方向默认为 `'column'`，可通过选项覆盖 */
export const blockConstructorSection = builders.blockConstructorSection;

/** 创建方法预设分区的 Vanilla 嵌入节点，默认标题为 `'Method'` 且字段排布方向默认为 `'column'`，可通过选项覆盖 */
export const blockMethodSection = builders.blockMethodSection;

/** 创建属性预设分区的 Vanilla 嵌入节点，默认标题为 `'Property'`，可通过选项覆盖标题及分区配置 */
export const blockPropertySection = builders.blockPropertySection;
