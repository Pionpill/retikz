import { axesInputEmbedAdapter } from '@retikz/standard-vanilla/presentation';
import type { InputAxes } from '@retikz/standard/presentation';
import type { FC } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';

/** React Axes 组件接受的 Standard authoring 输入 */
export type AxesProps = InputAxes;

const AxesComponent: FC<AxesProps> = () => null;

/** Standard Axes 的 React Tier 2 authoring 组件 */
export const Axes = AxesComponent as StandardEmbeddableComponent<AxesProps>;

Axes.displayName = StandardDisplayName.Axes;
Axes.isTier2Embeddable = true;
Axes.inputEmbedAdapter = axesInputEmbedAdapter;
