import type {
  BlockFieldOptions,
  BlockHeaderOptions,
  BlockOptions,
  BlockPart,
  BlockRegionOptions,
  BlockSectionOptions,
  BlockTextOptions,
} from './schema';

/** 基于统一节点构造器生成全套 Block 语义构建函数 */
export const createBlockBuilders = <TChild, TResult>(build: (part: BlockPart<TChild>) => TResult) => {
  const section = (options: BlockSectionOptions<TChild> = {}) => build({ ...options, type: 'blockSection' });
  const preset =
    (title: string, defaults?: Pick<BlockSectionOptions<never>, 'fieldDirection'>) =>
    (options: BlockSectionOptions<TChild> = {}) =>
      section({ ...defaults, ...options, title: options.title ?? title });

  return {
    block: (options: BlockOptions<TChild> = {}) => build({ ...options, type: 'block' }),
    blockHeader: (options: BlockHeaderOptions<TChild> = {}) => build({ ...options, type: 'blockHeader' }),
    blockContent: (options: BlockRegionOptions<TChild> = {}) => build({ ...options, type: 'blockContent' }),
    blockFooter: (options: BlockRegionOptions<TChild> = {}) => build({ ...options, type: 'blockFooter' }),
    blockSection: section,
    blockField: (options: BlockFieldOptions) => build({ ...options, type: 'blockField' }),
    blockTitle: (options: BlockTextOptions) => build({ ...options, type: 'blockTitle' }),
    blockDescription: (options: BlockTextOptions) => build({ ...options, type: 'blockDescription' }),
    blockInputSection: preset('Input'),
    blockOutputSection: preset('Output'),
    blockLogicSection: preset('Logic'),
    blockConstructorSection: preset('Constructor', { fieldDirection: 'column' }),
    blockMethodSection: preset('Method', { fieldDirection: 'column' }),
    blockPropertySection: preset('Property'),
  };
};
