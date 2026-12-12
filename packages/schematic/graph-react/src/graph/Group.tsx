import type { InputGroup } from '@retikz/graph-vanilla';
import { groupInputEmbedAdapter } from '@retikz/graph-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import { GraphDisplayName } from '../display-name';
import type { GraphEmbeddableComponent } from '../embeddable-component';
import { collectGroupInput } from './authoring';

/** `<Group>` 组件属性 */
export type GroupProps = Omit<InputGroup, 'children'> &
  Readonly<{
    /** 分组内按声明顺序排列的 Core 或 Tier 2 子元素 */
    children?: ReactNode;
  }>;

const createGroupInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const collected = collectGroupInput(props, context.id);
  return collected.input;
};

const GroupComponent: FC<GroupProps> = () => null;

/** 在 React 中声明一个带可见外框与局部上下文的 Graph 分组容器 */
export const Group = GroupComponent as GraphEmbeddableComponent<GroupProps>;

Group.displayName = GraphDisplayName.Group;
Group.isTier2Embeddable = true;
Group.inputEmbedAdapter = groupInputEmbedAdapter;
Group.createInputEmbedProps = createGroupInput;
