import { convertReactToInputScene } from '@retikz/react';
import type { ReactInputEmbedContext } from '@retikz/react';
import { blockInputEmbedAdapter } from '@retikz/standard-vanilla/block';
import { createBlockBuilders, mapBlockChildren } from '@retikz/standard/block';
import type {
  BlockFieldOptions,
  BlockHeaderOptions,
  BlockOptions,
  BlockPart,
  BlockRegionOptions,
  BlockSectionOptions,
  BlockTextOptions,
} from '@retikz/standard/block';
import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import { Children, Fragment, isValidElement } from 'react';
import type { FC, ReactNode } from 'react';

import type { StandardEmbeddableComponent } from '../embeddable-component';

type PartProps = { part: BlockPart<ReactNode> };

type WithChildren<TOptions> = Omit<TOptions, 'children'> & { children?: ReactNode };

/** Block 外壳的 React 作者属性 */
export type BlockProps = WithChildren<BlockOptions<ReactNode>>;

/** BlockHeader 的 React 作者属性 */
export type BlockHeaderProps = WithChildren<BlockHeaderOptions<ReactNode>>;

/** BlockSection 及各预设分区的 React 作者属性 */
export type BlockSectionProps = WithChildren<BlockSectionOptions<ReactNode>>;

/** BlockField 的 React 作者属性 */
export type BlockFieldProps = BlockFieldOptions;

/** BlockTitle 与 BlockDescription 的 React 作者属性 */
export type BlockTextProps = Omit<BlockTextOptions, 'text'> &
  ({ text: BlockTextOptions['text']; children?: never } | { children: string; text?: never });

const PartComponent: FC<PartProps> = () => null;

const Part = PartComponent as StandardEmbeddableComponent<PartProps>;
Part.isTier2Embeddable = true;
Part.inputEmbedAdapter = blockInputEmbedAdapter;
Part.createInputEmbedProps = (props, context: ReactInputEmbedContext) =>
  mapBlockChildren((props as PartProps).part, (child, path) => {
    const children = convertReactToInputScene(child, { embedIdPrefix: [context.id, ...path].join(':') }).children;
    if (children.length !== 1) {
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: 'Block drawing slots require one drawing.',
        details: { path },
      });
    }

    return children[0];
  });

const builders = createBlockBuilders((part: BlockPart<ReactNode>) => <Part part={part} />);

const collectDrawings = (children: ReactNode): Array<ReactNode> => {
  const result: Array<ReactNode> = [];
  Children.forEach(children, child => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment)
      result.push(...collectDrawings(child.props.children));
    else if (isValidElement(child)) result.push(child);
  });

  return result;
};

/** 仅展开 React.Fragment 与有序 children，布局和样式由 Standard 定义 */
const normalizeRegionProps = <TProps extends BlockProps>(props: TProps) => {
  const { children, ...rest } = props;
  return children === undefined ? rest : { ...rest, children: collectDrawings(children) };
};

/** Standard Block 外壳组件 */
export const Block = (props: BlockProps) => builders.block(normalizeRegionProps(props));

/** Standard Block 头部区域组件 */
export const BlockHeader = (props: BlockHeaderProps) => builders.blockHeader(normalizeRegionProps(props));

/** Standard Block 内容区域组件 */
export const BlockContent = (props: WithChildren<BlockRegionOptions<ReactNode>>) =>
  builders.blockContent(normalizeRegionProps(props));

/** Standard Block 底部区域组件 */
export const BlockFooter = (props: WithChildren<BlockRegionOptions<ReactNode>>) =>
  builders.blockFooter(normalizeRegionProps(props));

/** Standard Block 分区组件 */
export const BlockSection = (props: BlockSectionProps) => builders.blockSection(normalizeRegionProps(props));

/** Standard Block 输入预设分区组件 */
export const BlockInputSection = (props: BlockSectionProps) => builders.blockInputSection(normalizeRegionProps(props));

/** Standard Block 输出预设分区组件 */
export const BlockOutputSection = (props: BlockSectionProps) =>
  builders.blockOutputSection(normalizeRegionProps(props));

/** Standard Block 逻辑预设分区组件 */
export const BlockLogicSection = (props: BlockSectionProps) => builders.blockLogicSection(normalizeRegionProps(props));

/** Standard Block 方法预设分区组件 */
export const BlockMethodSection = (props: BlockSectionProps) =>
  builders.blockMethodSection(normalizeRegionProps(props));

/** Standard Block 构造函数预设分区组件 */
export const BlockConstructorSection = (props: BlockSectionProps) =>
  builders.blockConstructorSection(normalizeRegionProps(props));

/** Standard Block 属性预设分区组件 */
export const BlockPropertySection = (props: BlockSectionProps) =>
  builders.blockPropertySection(normalizeRegionProps(props));

/** Standard Block 键值字段行组件 */
export const BlockField = (props: BlockFieldProps) => builders.blockField(props);

/** Standard Block 主标题组件 */
export const BlockTitle = ({ text, children, ...options }: BlockTextProps) =>
  builders.blockTitle({ ...options, text: text ?? children });

/** Standard Block 辅助说明组件 */
export const BlockDescription = ({ text, children, ...options }: BlockTextProps) =>
  builders.blockDescription({ ...options, text: text ?? children });
