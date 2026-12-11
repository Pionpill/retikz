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

/** React Frame 组件接受的 Standard authoring 输入 */
export type FrameProps = Omit<InputFrameConfig, 'children'> & {
  /** FrameTitle、FrameDescription 与参与 body bounds 的 Core Node children */
  children: ReactNode;
};

/** 按正文来源分支移除标题不使用的位置与事件字段 */
type FrameHeaderProps<TNode extends NodeProps> = TNode extends NodeProps
  ? Omit<TNode, 'aliasIds' | 'position' | keyof HydrationEventProps> &
      (TNode extends { text: unknown } ? unknown : { children: NonNullable<ReactNode> })
  : never;

/** Frame 主标题接受的 JSON-safe Node authoring 字段 */
export type FrameTitleProps = FrameHeaderProps<NodeProps>;

/** Frame 辅助说明接受的 JSON-safe Node authoring 字段 */
export type FrameDescriptionProps = FrameHeaderProps<NodeProps>;

type FrameParts = {
  body: Array<ReactNode>;
  title?: InputFrameHeaderNode;
  description?: InputFrameHeaderNode;
};

/** 收集 Node-like header JSX 为延后归一化的 Vanilla InputNode */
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

/** 声明 Frame 的 Node-like 主标题，只能作为 Frame 的直接 child */
export const FrameTitle: FC<FrameTitleProps> = () => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message: 'FrameTitle must be used as a direct child of Frame.',
    details: { component: 'FrameTitle' },
  });
};

/** 声明 Frame 的 Node-like 辅助说明，只能作为 Frame 的直接 child */
export const FrameDescription: FC<FrameDescriptionProps> = () => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message: 'FrameDescription must be used as a direct child of Frame.',
    details: { component: 'FrameDescription' },
  });
};

/** 从 Frame 的透明 Fragment 与直接 children 中提取唯一语义 parts */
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

/** 将 Frame marker 与 Node children 收集为 Standard Vanilla Input */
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

/** Standard Frame 的 React Tier 2 authoring 组件 */
export const Frame = FrameComponent as StandardEmbeddableComponent<FrameProps>;

Frame.displayName = StandardDisplayName.Frame;

Frame.isTier2Embeddable = true;

Frame.inputEmbedAdapter = frameInputEmbedAdapter;

Frame.createInputEmbedProps = createFrameInput;

FrameTitle.displayName = StandardDisplayName.FrameTitle;

FrameDescription.displayName = StandardDisplayName.FrameDescription;
