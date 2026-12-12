import type { HydrationEventProps, NodeProps, ReactInputEmbedContext } from '@retikz/react';
import { convertReactToInputScene, Node } from '@retikz/react';
import type { InputFrame, InputFrameHeaderNode } from '@retikz/standard-vanilla/presentation';
import { frameInputEmbedAdapter } from '@retikz/standard-vanilla/presentation';
import type { InputFrameConfig } from '@retikz/standard/presentation';
import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import type { FC, ReactNode } from 'react';
import { Children, createElement, Fragment, isValidElement } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';

/**
 * 内容画框组件 `Frame` 的属性配置
 * @description 继承 `@retikz/standard/presentation` 的 `InputFrameConfig`（外框样式、内边距、标题间距、标题排列方向与作用域属性），并通过 `children` 声明正文核心节点及可选的 `FrameTitle`、`FrameDescription` 标记组件；主标题与辅助说明既可通过 `title`/`description` 属性提供，也可通过对应子标记组件提供，但同一项不可同时使用两种方式
 */
export type FrameProps = Omit<InputFrameConfig, 'children'> & {
  /** 画框正文的核心 `Node` 子元素（至少需要一个），以及可选的单个 `FrameTitle` 与单个 `FrameDescription` 标记组件（允许用 `Fragment` 分组） */
  children: ReactNode;
};

/** 从 `NodeProps` 中移除由画框自动计算的定位、别名与宿主事件字段，并在未提供 `text` 时要求传入非空 `children` */
type FrameHeaderProps<TNode extends NodeProps> = TNode extends NodeProps
  ? Omit<TNode, 'aliasIds' | 'position' | keyof HydrationEventProps> &
      (TNode extends { text: unknown } ? unknown : { children: NonNullable<ReactNode> })
  : never;

/** `FrameTitle` 主标题标记组件的属性配置，复用核心 `Node` 的文本、外观与布局属性，并移除由画框自动计算的 `position`、`aliasIds` 与宿主交互事件字段 */
export type FrameTitleProps = FrameHeaderProps<NodeProps>;

/** `FrameDescription` 辅助说明标记组件的属性配置，复用核心 `Node` 的文本、外观与布局属性，并移除由画框自动计算的 `position`、`aliasIds` 与宿主交互事件字段 */
export type FrameDescriptionProps = FrameHeaderProps<NodeProps>;

type FrameParts = {
  body: Array<ReactNode>;
  title?: InputFrameHeaderNode;
  description?: InputFrameHeaderNode;
};

/**
 * 将 `FrameTitle` 或 `FrameDescription` 的属性经核心 `Node` 转换为可序列化的画框标题节点输入
 * @param props 标题或辅助说明标记组件上声明的属性
 * @param kind 当前转换的标题部位类型，用于在校验失败时生成精准诊断信息
 * @returns 带有必填 `text` 的画框标题节点输入
 * @throws `RetikzStandardError` 当转换结果不恰好包含单个非复合、带文本的核心 `Node` 时抛出
 */
const convertHeaderProps = (
  props: FrameTitleProps | FrameDescriptionProps,
  kind: 'title' | 'description',
): InputFrameHeaderNode => {
  const input = convertReactToInputScene(createElement(Node, { ...props, position: [0, 0] }));
  const children = input.children;
  if (children.length !== 1) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: `Frame ${kind} must contain exactly one Core Node authoring input.`,
      details: { childCount: children.length, kind },
    });
  }

  const child = children[0];
  if (child.type !== 'node' || 'namespace' in child || child.text === undefined) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: `Frame ${kind} must contain exactly one Core Node authoring input.`,
      details: { childType: child.type, kind },
    });
  }

  return { ...child, text: child.text };
};

/**
 * 声明画框主标题的语义标记组件，必须作为 `Frame` 的直接子元素使用（允许包裹在 `Fragment` 内）
 * @description 每个 `Frame` 至多包含一个 `FrameTitle`，且不可与 `Frame` 的 `title` 属性同时提供；独立渲染或在 `Frame` 之外使用时会抛出 `RetikzStandardError`
 */
export const FrameTitle: FC<FrameTitleProps> = () => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message: 'FrameTitle must be used as a direct child of Frame.',
    details: { component: 'FrameTitle' },
  });
};

/**
 * 声明画框辅助说明的语义标记组件，必须作为 `Frame` 的直接子元素使用（允许包裹在 `Fragment` 内）
 * @description 每个 `Frame` 至多包含一个 `FrameDescription`，且不可与 `Frame` 的 `description` 属性同时提供；独立渲染或在 `Frame` 之外使用时会抛出 `RetikzStandardError`
 */
export const FrameDescription: FC<FrameDescriptionProps> = () => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message: 'FrameDescription must be used as a direct child of Frame.',
    details: { component: 'FrameDescription' },
  });
};

/**
 * 递归展开 `Fragment` 并从 `Frame` 的直接子元素中拆分正文节点、主标题与辅助说明
 * @param children `Frame` 组件传入的 React 子元素
 * @returns 拆分后的正文节点数组以及可选的主标题与辅助说明输入
 * @throws `RetikzStandardError` 当出现多个 `FrameTitle` 或多个 `FrameDescription` 时抛出
 */
const readFrameParts = (children: ReactNode): FrameParts => {
  const result: FrameParts = { body: [] };

  const visit = (nodes: ReactNode): void => {
    Children.forEach(nodes, child => {
      if (isValidElement(child) && child.type === Fragment) {
        visit((child.props as { children?: ReactNode }).children);
        return;
      }

      if (isValidElement<FrameTitleProps>(child) && child.type === FrameTitle) {
        if (result.title !== undefined) {
          throw new RetikzStandardError({
            code: RetikzStandardErrorCode.AuthoringInvalid,
            message: 'Frame accepts at most one FrameTitle.',
            details: { marker: 'FrameTitle' },
          });
        }

        result.title = convertHeaderProps(child.props, 'title');

        return;
      }

      if (isValidElement<FrameDescriptionProps>(child) && child.type === FrameDescription) {
        if (result.description !== undefined) {
          throw new RetikzStandardError({
            code: RetikzStandardErrorCode.AuthoringInvalid,
            message: 'Frame accepts at most one FrameDescription.',
            details: { marker: 'FrameDescription' },
          });
        }

        result.description = convertHeaderProps(child.props, 'description');

        return;
      }

      result.body.push(child);
    });
  };

  visit(children);

  return result;
};

/**
 * 将 `Frame` 的属性、标题标记组件与正文子元素收集为标准库画框输入结构
 * @param props `Frame` 元素上声明的原始属性对象
 * @param context 当前嵌入节点的场景收集上下文，用于为正文子元素生成稳定的嵌套标识前缀
 * @returns 可交由 `frameInputEmbedAdapter` 降级的 `InputFrame` 数据
 * @throws `RetikzStandardError` 当 `title` 或 `description` 同时通过属性和子标记组件提供时抛出
 */
const createFrameInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { children, ...input } = props as FrameProps;
  const parts = readFrameParts(children);
  for (const header of ['title', 'description'] as const) {
    if (input[header] !== undefined && parts[header] !== undefined)
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: `Frame ${header} must be supplied either as a prop or as a marker, not both.`,
        details: { header },
      });
  }
  const bodyInput = convertReactToInputScene(parts.body, { embedIdPrefix: `${context.id}:body` });
  const childrenInput = bodyInput.children;

  const inputProps: InputFrame = {
    ...input,
    children: childrenInput,
    ...(parts.title === undefined ? {} : { title: parts.title }),
    ...(parts.description === undefined ? {} : { description: parts.description }),
  };
  return inputProps;
};

const FrameComponent: FC<FrameProps> = () => null;

/**
 * 为一组核心节点绘制带边框、内边距与可选标题区的内容画框组件，对应 `@retikz/standard/presentation` 的 `frame` 复合图元
 * @description 自动根据正文核心节点与标题区的包围盒计算外框尺寸与标题排布。正文通过 `children` 传入核心 `Node` 元素；可选主标题与辅助说明既可通过 `title`/`description` 属性配置，也可作为直接子元素使用 `FrameTitle` 与 `FrameDescription` 声明，但两者互斥
 */
export const Frame = FrameComponent as StandardEmbeddableComponent<FrameProps>;

Frame.displayName = StandardDisplayName.Frame;

Frame.isTier2Embeddable = true;

Frame.inputEmbedAdapter = frameInputEmbedAdapter;

Frame.createInputEmbedProps = createFrameInput;

FrameTitle.displayName = StandardDisplayName.FrameTitle;

FrameDescription.displayName = StandardDisplayName.FrameDescription;
