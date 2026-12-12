import type { IRTextBlock } from '@retikz/core';
import type { InputEntity } from '@retikz/graph-vanilla';
import { entityInputEmbedAdapter } from '@retikz/graph-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import { GraphDisplayName } from '../display-name';
import type { GraphEmbeddableComponent } from '../embeddable-component';
import { collectEntityInput } from './authoring';

/** `<Entity>` 组件属性；文本内容可通过 `text` 属性或 JSX 文本子节点二选一提供 */
export type EntityProps = Omit<InputEntity, 'type' | 'text'> &
  ({ text?: IRTextBlock; children?: never } | { text?: never; children?: ReactNode });

const createEntityInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) =>
  collectEntityInput(props as EntityProps, context.id);

const EntityComponent: FC<EntityProps> = () => null;

/** 在 React 中声明一个 Graph 实体节点，支持通过 `text` 属性或 JSX 文本 / `<Text>` 子节点填写内容 */
export const Entity = EntityComponent as GraphEmbeddableComponent<EntityProps>;

Entity.displayName = GraphDisplayName.Entity;
Entity.isTier2Embeddable = true;
Entity.inputEmbedAdapter = entityInputEmbedAdapter;
Entity.createInputEmbedProps = createEntityInput;
