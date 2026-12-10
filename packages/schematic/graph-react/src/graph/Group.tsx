import type { InputGroup } from '@retikz/graph-vanilla';
import { groupInputEmbedAdapter } from '@retikz/graph-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import { GraphDisplayName } from '../display-name';
import type { GraphEmbeddableComponent } from '../embeddable-component';
import { collectGroupInput } from './authoring';

/** Group Source 的 React 编写参数 */
export type GroupProps = Omit<InputGroup, 'children'> &
  Readonly<{
    /** 任意 Kernel 或 Tier 2 semantic children */
    children?: ReactNode;
  }>;

const createGroupInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const collected = collectGroupInput(props, context.id);
  return collected.input;
};

const GroupComponent: FC<GroupProps> = () => null;

/** 将 Group Source 接入 React 编写流程 */
export const Group = GroupComponent as GraphEmbeddableComponent<GroupProps>;

Group.displayName = GraphDisplayName.Group;
Group.isTier2Embeddable = true;
Group.inputEmbedAdapter = groupInputEmbedAdapter;
Group.createInputEmbedProps = createGroupInput;
