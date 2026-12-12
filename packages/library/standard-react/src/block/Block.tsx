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

/**
 * 卡片外壳组件 `Block` 的属性配置
 * @description 继承 `@retikz/standard/block` 的 `BlockOptions`，支持通过 `color` 指定头部主题强调色、通过 `note` 在直接头部标题旁显示附注，并将子项槽位映射为支持 `Fragment` 展开的 React `children`
 */
export type BlockProps = WithChildren<BlockOptions<ReactNode>>;

/**
 * 卡片头部区域组件 `BlockHeader` 的属性配置
 * @description 继承 `@retikz/standard/block` 的 `BlockHeaderOptions`；除中间纵向排布的 React `children` 外，可通过 `prefix` 与 `suffix` 传入单个绘图元素作为前后缀装饰
 */
export type BlockHeaderProps = WithChildren<BlockHeaderOptions<ReactNode>>;

/**
 * 卡片分区组件 `BlockSection` 及各预设分区组件共用的属性配置
 * @description 继承 `@retikz/standard/block` 的 `BlockSectionOptions`，支持配置分区标题、行内摘要 `summary`、底部附注 `footnote`、直接子字段默认排版以及 React `children`
 */
export type BlockSectionProps = WithChildren<BlockSectionOptions<ReactNode>>;

/**
 * 键值字段行组件 `BlockField` 的属性配置
 * @description 直接对应 `@retikz/standard/block` 的 `BlockFieldOptions`，用于配置必填 `value`、可选 `label`、双列比例、排列方向与首行连线锚点外延距离
 */
export type BlockFieldProps = BlockFieldOptions;

/**
 * 主标题组件 `BlockTitle` 与辅助说明组件 `BlockDescription` 共用的属性配置
 * @description 继承 `@retikz/standard/block` 的 `BlockTextOptions`；正文内容既可通过 `text` 属性传入（支持富文本块），也可直接作为字符串 `children` 书写，两者互斥
 */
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

/**
 * 递归展开 React `Fragment` 并按声明顺序收集其中的有效 React 元素，忽略纯文本与空节点
 * @param children 区域组件传入的 React 子节点
 * @returns 扁平化后的有效 React 元素数组
 */
const collectDrawings = (children: ReactNode): Array<ReactNode> => {
  const result: Array<ReactNode> = [];
  Children.forEach(children, child => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment)
      result.push(...collectDrawings(child.props.children));
    else if (isValidElement(child)) result.push(child);
  });

  return result;
};

/**
 * 将区域组件属性中的 React `children` 规范化为已展开 `Fragment` 的有序元素数组，供底层 Block 构建器消费
 * @template TProps 区域类组件的属性类型
 * @param props 区域组件接收到的原始属性对象
 * @returns 替换 `children` 为有序元素数组后的属性对象；未传入 `children` 时省略该字段
 */
const normalizeRegionProps = <TProps extends BlockProps>(props: TProps) => {
  const { children, ...rest } = props;
  return children === undefined ? rest : { ...rest, children: collectDrawings(children) };
};

/**
 * 卡片式结构块外壳组件，对应 `@retikz/standard/block` 的 `block` 部件
 * @description 按声明顺序纵向堆叠 `BlockHeader`、`BlockContent`、`BlockFooter` 或其他绘图子元素，并可通过 `color` 与 `note` 为直接头部提供主题强调色与标题旁附注
 */
export const Block = (props: BlockProps) => builders.block(normalizeRegionProps(props));

/**
 * 卡片头部区域组件，对应 `@retikz/standard/block` 的 `blockHeader` 部件
 * @description 横向排布可选的 `prefix` 前置装饰、中间纵向堆叠的标题与说明 `children`，以及可选的 `suffix` 后置装饰；`prefix` 与 `suffix` 插槽各须解析为单个绘图元素
 */
export const BlockHeader = (props: BlockHeaderProps) => builders.blockHeader(normalizeRegionProps(props));

/**
 * 卡片主体内容区域组件，对应 `@retikz/standard/block` 的 `blockContent` 部件
 * @description 按声明顺序纵向堆叠 `BlockSection`、`BlockField` 或其他嵌入式绘图子元素，支持 `BlockRegionOptions` 中的外观与弹性布局配置
 */
export const BlockContent = (props: WithChildren<BlockRegionOptions<ReactNode>>) =>
  builders.blockContent(normalizeRegionProps(props));

/**
 * 卡片底部区域组件，对应 `@retikz/standard/block` 的 `blockFooter` 部件
 * @description 默认横向排列并靠末端对齐放置操作项、状态标记或附加子图，支持 `BlockRegionOptions` 中的外观与弹性布局配置
 */
export const BlockFooter = (props: WithChildren<BlockRegionOptions<ReactNode>>) =>
  builders.blockFooter(normalizeRegionProps(props));

/**
 * 卡片内容分区组件，对应 `@retikz/standard/block` 的 `blockSection` 部件
 * @description 用于将一组字段或绘图归类并可选展示标题、行内摘要 `summary` 与底部附注 `footnote`；设置 `id` 后可作为连接线的起止目标
 */
export const BlockSection = (props: BlockSectionProps) => builders.blockSection(normalizeRegionProps(props));

/**
 * 预设标题为 `'Input'` 的卡片内容分区组件，底层对应 `blockInputSection`
 * @description 适合展示输入参数或入口数据，传入 `title` 可覆盖默认标题
 */
export const BlockInputSection = (props: BlockSectionProps) => builders.blockInputSection(normalizeRegionProps(props));

/**
 * 预设标题为 `'Output'` 的卡片内容分区组件，底层对应 `blockOutputSection`
 * @description 适合展示输出结果或返回值，传入 `title` 可覆盖默认标题
 */
export const BlockOutputSection = (props: BlockSectionProps) =>
  builders.blockOutputSection(normalizeRegionProps(props));

/**
 * 预设标题为 `'Logic'` 的卡片内容分区组件，底层对应 `blockLogicSection`
 * @description 适合展示核心逻辑步骤、规则说明或嵌套流程子图，传入 `title` 可覆盖默认标题
 */
export const BlockLogicSection = (props: BlockSectionProps) => builders.blockLogicSection(normalizeRegionProps(props));

/**
 * 预设标题为 `'Method'` 且直接子字段默认采用上下堆叠排布（`fieldDirection: 'column'`）的卡片内容分区组件，底层对应 `blockMethodSection`
 * @description 适合展示方法签名与说明列表，传入 `title` 或 `fieldDirection` 可覆盖默认配置
 */
export const BlockMethodSection = (props: BlockSectionProps) =>
  builders.blockMethodSection(normalizeRegionProps(props));

/**
 * 预设标题为 `'Constructor'` 且直接子字段默认采用上下堆叠排布（`fieldDirection: 'column'`）的卡片内容分区组件，底层对应 `blockConstructorSection`
 * @description 适合展示构造函数重载列表，传入 `title` 或 `fieldDirection` 可覆盖默认配置
 */
export const BlockConstructorSection = (props: BlockSectionProps) =>
  builders.blockConstructorSection(normalizeRegionProps(props));

/**
 * 预设标题为 `'Property'` 的卡片内容分区组件，底层对应 `blockPropertySection`
 * @description 适合展示对象或类的属性键值对，传入 `title` 可覆盖默认标题
 */
export const BlockPropertySection = (props: BlockSectionProps) =>
  builders.blockPropertySection(normalizeRegionProps(props));

/**
 * 卡片键值字段行组件，对应 `@retikz/standard/block` 的 `blockField` 部件
 * @description 按左右双列或上下堆叠方式展示可选 `label` 与必填 `value`；指定 `id` 时会在首行左右边界自动提供 `in` 与 `out` 连线锚点
 */
export const BlockField = (props: BlockFieldProps) => builders.blockField(props);

/**
 * 卡片主标题文本组件，对应 `@retikz/standard/block` 的 `blockTitle` 部件
 * @description 默认采用加粗与单行省略样式；标题内容可通过 `text` 属性或字符串 `children` 提供，两者互斥
 */
export const BlockTitle = ({ text, children, ...options }: BlockTextProps) =>
  builders.blockTitle({ ...options, text: text ?? children });

/**
 * 卡片辅助说明文本组件，对应 `@retikz/standard/block` 的 `blockDescription` 部件
 * @description 默认采用淡化小字号并支持自动换行，通常紧随 `BlockTitle` 之后；说明内容可通过 `text` 属性或字符串 `children` 提供，两者互斥
 */
export const BlockDescription = ({ text, children, ...options }: BlockTextProps) =>
  builders.blockDescription({ ...options, text: text ?? children });
