import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Node } from '@retikz/react';
import { blockSurfaceAdapter } from '@retikz/standard-vanilla/block';
import type {
  BlockFieldOptions,
  BlockHeaderOptions,
  BlockOptions,
  BlockRegionOptions,
  BlockSectionOptions,
  BlockTextOptions,
} from '@retikz/standard/block';
import { createBlockBuilders } from '@retikz/standard/block';
import type { FC, ReactNode, ReactElement } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import type { SurfaceProps } from '../presentation/surface';
import { Surface } from '../presentation/surface';
import type { StandardEmbeddableComponent } from '../shared';

type BlockSurfaceProps = SurfaceProps & { color: string };
const BlockSurfaceComponent: FC<BlockSurfaceProps> = () => null;
const BlockSurface = BlockSurfaceComponent as StandardEmbeddableComponent<BlockSurfaceProps>;
BlockSurface.isTier2Embeddable = true;
BlockSurface.inputEmbedAdapter = blockSurfaceAdapter;
BlockSurface.createInputEmbedProps = Surface.createInputEmbedProps;

const builders = createBlockBuilders<ReactNode, ReactElement>({
  blockSurface: ({ child, ...props }) => <BlockSurface {...props}>{child}</BlockSurface>,
  node: ({ type: _type, text, ...props }) => <Node {...props} text={text ?? ''} />,
  surface: ({ child, ...props }) => <Surface {...props}>{child}</Surface>,
  flex: ({ children, ...props }) => (
    <FlexLayout {...props}>
      {children.map(({ child, kind: _kind, key, ...item }, index) => (
        <FlexLayoutItem key={key ?? index} {...item}>
          {child}
        </FlexLayoutItem>
      ))}
    </FlexLayout>
  ),
});
type WithChildren<TOptions> = Omit<TOptions, 'children'> & { children?: ReactNode };
export type BlockProps = WithChildren<BlockOptions<ReactNode>>;
export type BlockHeaderProps = WithChildren<BlockHeaderOptions<ReactNode>>;
export type BlockSectionProps = WithChildren<BlockSectionOptions<ReactNode>>;
export type BlockFieldProps = BlockFieldOptions<ReactNode>;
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
  return { ...props, children: drawings(props.children) };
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
