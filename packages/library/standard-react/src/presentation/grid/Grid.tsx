import { gridInputEmbedAdapter } from '@retikz/standard-vanilla/presentation';
import type { InputGrid } from '@retikz/standard/presentation';
import type { FC } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';

/** React Grid 组件接受的 Standard authoring 输入 */
export type GridProps = InputGrid;

const GridComponent: FC<GridProps> = () => null;

/** Standard Grid 的 React Tier 2 authoring 组件 */
export const Grid = GridComponent as StandardEmbeddableComponent<GridProps>;

Grid.displayName = StandardDisplayName.Grid;
Grid.isTier2Embeddable = true;
Grid.inputEmbedAdapter = gridInputEmbedAdapter;
