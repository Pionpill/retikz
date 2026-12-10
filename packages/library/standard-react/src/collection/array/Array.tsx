import type { ReactInputEmbedContext } from '@retikz/react';
import type { InputArray } from '@retikz/standard-vanilla/collection';
import { arrayInputEmbedAdapter } from '@retikz/standard-vanilla/collection';
import type { IRArrayCell } from '@retikz/standard/collection';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';
import type { CellProps } from '../cell';
import { createLinearCellsInput } from '../cell';
import { ArrayItem } from './ArrayItem';

/**
 * Array 的 React authoring 属性
 * @description data、items、skeleton 与 ArrayItem children 内容入口互斥；全部省略时生成空数组。dataExpand 仅用于 data 入口
 */
type ReactArrayInput<TInput> = TInput extends { items: Array<unknown> }
  ? Omit<TInput, 'items'> &
      (
        | { items: Array<string | CellProps<IRArrayCell['layout']>>; children?: never }
        | { items?: never; children?: ReactNode }
      )
  : TInput & { children?: never };

export type ArrayProps = ReactArrayInput<InputArray>;

/** 保留单元格样式并收集每格的唯一 drawable */
const createArrayInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const authored = props as ArrayProps;
  if (authored.skeleton !== undefined || authored.data !== undefined) return authored satisfies InputArray;
  const { items, children, ...input } = authored;
  const collected = createLinearCellsInput(items, children, ArrayItem, 'Array', context);
  const result: InputArray = {
    ...input,
    items: collected.cells,
  };

  return result;
};

const ArrayComponent: FC<ArrayProps> = () => null;

/** Standard Array 呈现组件 */
export const Array = ArrayComponent as StandardEmbeddableComponent<ArrayProps>;
Array.displayName = StandardDisplayName.Array;
Array.isTier2Embeddable = true;
Array.inputEmbedAdapter = arrayInputEmbedAdapter;
Array.createInputEmbedProps = createArrayInput;
