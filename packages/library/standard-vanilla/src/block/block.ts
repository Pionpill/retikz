import { pathClipProvider } from '@retikz/extension';
import type { PropertyPath } from '@retikz/foundation';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';
import { blockProviders, createBlock, createBlockBuilders, mapBlockChildren } from '@retikz/standard/block';
import type { BlockPart } from '@retikz/standard/block';
import { RetikzStandardError, RetikzStandardErrorCode, surfaceProvider } from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputChild, InputEmbedAdapter } from '@retikz/vanilla';

/** 将 Block 作者输入下沉为持久化 Standard Block 意图的 Vanilla 嵌入适配器 */
export const blockInputEmbedAdapter: InputEmbedAdapter<BlockPart<InputChild>> = {
  kind: 'standard.block',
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

/** 通过 Vanilla adapter 声明 Standard Block 外壳 */
export const block = builders.block;

/** 通过 Vanilla adapter 声明 Block 头部区域 */
export const blockHeader = builders.blockHeader;

/** 通过 Vanilla adapter 声明 Block 内容区域 */
export const blockContent = builders.blockContent;

/** 通过 Vanilla adapter 声明 Block 底部区域 */
export const blockFooter = builders.blockFooter;

/** 通过 Vanilla adapter 声明 Block 主标题 */
export const blockTitle = builders.blockTitle;

/** 通过 Vanilla adapter 声明 Block 辅助说明 */
export const blockDescription = builders.blockDescription;

/** 通过 Vanilla adapter 声明 Block 分区 */
export const blockSection = builders.blockSection;

/** 通过 Vanilla adapter 声明 Block 键值字段行 */
export const blockField = builders.blockField;

/** 通过 Vanilla adapter 声明 Block 输入预设分区 */
export const blockInputSection = builders.blockInputSection;

/** 通过 Vanilla adapter 声明 Block 输出预设分区 */
export const blockOutputSection = builders.blockOutputSection;

/** 通过 Vanilla adapter 声明 Block 逻辑预设分区 */
export const blockLogicSection = builders.blockLogicSection;

/** 通过 Vanilla adapter 声明 Block 构造函数预设分区 */
export const blockConstructorSection = builders.blockConstructorSection;

/** 通过 Vanilla adapter 声明 Block 方法预设分区 */
export const blockMethodSection = builders.blockMethodSection;

/** 通过 Vanilla adapter 声明 Block 属性预设分区 */
export const blockPropertySection = builders.blockPropertySection;
