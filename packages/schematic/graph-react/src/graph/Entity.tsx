import type { IRTextBlock } from '@retikz/core';
import type { InputEntity } from '@retikz/graph-vanilla';
import { entityInputEmbedAdapter } from '@retikz/graph-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import { GraphDisplayName } from '../display-name';
import type { GraphEmbeddableComponent } from '../embeddable-component';
import { collectEntityInput } from './authoring';

/** Entity Source 的 React 编写参数 */
export type EntityProps = Omit<InputEntity, 'type' | 'text'> &
  ({ text?: IRTextBlock; children?: never } | { text?: never; children?: ReactNode });

const createEntityInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) =>
  collectEntityInput(props as EntityProps, context.id);

const EntityComponent: FC<EntityProps> = () => null;

/** 将 Entity Source 接入 React 编写流程 */
export const Entity = EntityComponent as GraphEmbeddableComponent<EntityProps>;

Entity.displayName = GraphDisplayName.Entity;
Entity.isTier2Embeddable = true;
Entity.inputEmbedAdapter = entityInputEmbedAdapter;
Entity.createInputEmbedProps = createEntityInput;
