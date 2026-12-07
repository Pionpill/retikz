import { convertReactToInputScene } from '@retikz/react';
import type { ReactInputEmbedContext } from '@retikz/react';
import { blockInputEmbedAdapter } from '@retikz/standard-vanilla/block';
import { createBlockBuilders, mapBlockChildren } from '@retikz/standard/block';
import type {
  BlockPart,
  BlockFieldOptions,
  BlockHeaderOptions,
  BlockOptions,
  BlockRegionOptions,
  BlockSectionOptions,
  BlockTextOptions,
} from '@retikz/standard/block';
import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import type { FC, ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import type { StandardEmbeddableComponent } from '../shared';

type PartProps = { part: BlockPart<ReactNode> };
const PartComponent: FC<PartProps> = () => null;
const Part = PartComponent as StandardEmbeddableComponent<PartProps>;
Part.isTier2Embeddable = true;
Part.inputEmbedAdapter = blockInputEmbedAdapter;
Part.createInputEmbedProps = (props, context: ReactInputEmbedContext) =>
  mapBlockChildren((props as PartProps).part, (child, path) => {
    const children = convertReactToInputScene(child, { embedIdPrefix: [context.id, ...path].join(':') }).children;
    if (children.length !== 1)
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: 'Block drawing slots require one drawing.',
        details: { path },
      });
    return children[0];
  });
const builders = createBlockBuilders((part: BlockPart<ReactNode>) => <Part part={part} />);
type WithChildren<TOptions> = Omit<TOptions, 'children'> & { children?: ReactNode };
export type BlockProps = WithChildren<BlockOptions<ReactNode>>;
export type BlockHeaderProps = WithChildren<BlockHeaderOptions<ReactNode>>;
export type BlockSectionProps = WithChildren<BlockSectionOptions<ReactNode>>;
export type BlockFieldProps = BlockFieldOptions;
export type BlockTextProps = Omit<BlockTextOptions, 'text'> &
  ({ text: BlockTextOptions['text']; children?: never } | { children: string; text?: never });

function drawings(children: ReactNode): Array<ReactNode> {
  const result: Array<ReactNode> = [];
  Children.forEach(children, child => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment)
      result.push(...drawings(child.props.children));
    else if (isValidElement(child)) result.push(child);
  });
  return result;
}
/** 仅展开 React.Fragment 与有序 children，布局和样式由 Standard 定义。 */
function regionProps<TProps extends BlockProps>(props: TProps) {
  const { children, ...rest } = props;
  return children === undefined ? rest : { ...rest, children: drawings(children) };
}
export const Block = (props: BlockProps) => builders.block(regionProps(props));
export const BlockHeader = (props: BlockHeaderProps) => builders.blockHeader(regionProps(props));
export const BlockContent = (props: WithChildren<BlockRegionOptions<ReactNode>>) =>
  builders.blockContent(regionProps(props));
export const BlockFooter = (props: WithChildren<BlockRegionOptions<ReactNode>>) =>
  builders.blockFooter(regionProps(props));
export const BlockSection = (props: BlockSectionProps) => builders.blockSection(regionProps(props));
export const BlockInputSection = (props: BlockSectionProps) => builders.blockInputSection(regionProps(props));
export const BlockOutputSection = (props: BlockSectionProps) => builders.blockOutputSection(regionProps(props));
export const BlockLogicSection = (props: BlockSectionProps) => builders.blockLogicSection(regionProps(props));
export const BlockMethodSection = (props: BlockSectionProps) => builders.blockMethodSection(regionProps(props));
export const BlockConstructorSection = (props: BlockSectionProps) =>
  builders.blockConstructorSection(regionProps(props));
export const BlockPropertySection = (props: BlockSectionProps) => builders.blockPropertySection(regionProps(props));
export const BlockField = (props: BlockFieldProps) => builders.blockField(props);
export const BlockTitle = ({ text, children, ...options }: BlockTextProps) =>
  builders.blockTitle({ ...options, text: text ?? children });
export const BlockDescription = ({ text, children, ...options }: BlockTextProps) =>
  builders.blockDescription({ ...options, text: text ?? children });

export {
  ClassBlock,
  FunctionBlock,
  InstanceBlock,
  LogicBlock,
  ModuleBlock,
  ObjectBlock,
  PackageBlock,
  TypeBlock,
} from './code-entities';
export type { FunctionBlockProps, LogicBlockProps } from './code-entities';
