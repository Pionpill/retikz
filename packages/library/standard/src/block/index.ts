import type { IRChild } from '@retikz/core';

import { createSurface } from '../presentation';
import { createBlockBuilders } from './builders';
import { bindBlockColor } from './theme';

export { bindBlockColor } from './theme';
export { composeBlockTitle as blockTitle, composeBlockDescription as blockDescription } from './_structure/text';
export * from './builders';
export type { BlockTextOptions } from './_structure/types';
/** 稀疏、可序列化的标准绘图 IR，无独立 Block discriminator。 */
export const {
  block,
  blockHeader,
  blockContent,
  blockFooter,
  blockSection,
  blockField,
  blockInputSection,
  blockOutputSection,
  blockLogicSection,
  blockConstructorSection,
  blockMethodSection,
  blockPropertySection,
} = createBlockBuilders<IRChild>({
  node: node => node,
  blockSurface: ({ color, child, ...props }) =>
    createSurface({ namespace: 'standard', type: 'surface', ...props, child: bindBlockColor(child, color) }),
  surface: options => createSurface({ namespace: 'standard', type: 'surface', ...options }),
  flex: options => ({ namespace: 'layout', type: 'flexLayout', ...options }),
});
