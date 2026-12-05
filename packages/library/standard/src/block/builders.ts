import type { IRChild } from '@retikz/core';
import type { IRFlexLayout } from '@retikz/layout/compose';

import type { InputSurfaceConfig } from '../presentation';
import type { BlockTextOptions } from './structure';

type SurfaceOptions = Omit<InputSurfaceConfig, 'type' | 'namespace' | 'child'>;
type FlexOptions = Omit<IRFlexLayout, 'type' | 'namespace' | 'children'>;

export type BlockFieldDirection = 'row' | 'column';
export type BlockRegionOptions<TChild = IRChild> = SurfaceOptions &
  Pick<FlexOptions, 'size' | 'gap' | 'justifyContent' | 'alignItems'> & { children?: Array<TChild> };
export type BlockOptions<TChild = IRChild> = BlockRegionOptions<TChild> & { color?: string; note?: string };
export type BlockHeaderOptions<TChild = IRChild> = BlockRegionOptions<TChild> & {
  prefix?: TChild;
  suffix?: TChild;
  contentGap?: FlexOptions['gap'];
};
export type BlockSectionOptions<TChild = IRChild> = BlockRegionOptions<TChild> & {
  columnRatio?: [number, number];
  fieldDirection?: BlockFieldDirection;
  title?: string;
  summary?: string | TChild;
  footnote?: string;
  hideTitle?: boolean;
};
export type BlockFieldOptions = Omit<BlockRegionOptions, 'children'> & {
  columnRatio?: BlockSectionOptions['columnRatio'];
  direction?: BlockFieldDirection;
  anchorOutset?: { left: number; right: number };
  label?: string | BlockTextOptions;
  value: string | BlockTextOptions;
};

export type BlockPart<TChild> =
  | ({ type: 'block' } & BlockOptions<TChild>)
  | ({ type: 'blockHeader' } & BlockHeaderOptions<TChild>)
  | ({ type: 'blockContent' | 'blockFooter' } & BlockRegionOptions<TChild>)
  | ({ type: 'blockSection' } & BlockSectionOptions<TChild>)
  | ({ type: 'blockField' } & BlockFieldOptions)
  | ({ type: 'blockTitle' | 'blockDescription' } & BlockTextOptions);
export type IRBlock = { namespace: 'standard' } & BlockPart<IRChild>;

export function createBlockBuilders<TChild, TResult>(build: (part: BlockPart<TChild>) => TResult) {
  const section = (options: BlockSectionOptions<TChild> = {}) => build({ ...options, type: 'blockSection' });
  const preset =
    (title: string, defaults?: Pick<BlockSectionOptions<never>, 'fieldDirection'>) =>
    (options: BlockSectionOptions<TChild> = {}) =>
      section({ ...defaults, ...options, title: options.title ?? title });
  return {
    block: (options: BlockOptions<TChild> = {}) => build({ ...options, type: 'block' }),
    blockHeader: (options: BlockHeaderOptions<TChild> = {}) => build({ ...options, type: 'blockHeader' }),
    blockContent: (options: BlockRegionOptions<TChild> = {}) => build({ ...options, type: 'blockContent' }),
    blockFooter: (options: BlockRegionOptions<TChild> = {}) => build({ ...options, type: 'blockFooter' }),
    blockSection: section,
    blockField: (options: BlockFieldOptions) => build({ ...options, type: 'blockField' }),
    blockTitle: (options: BlockTextOptions) => build({ ...options, type: 'blockTitle' }),
    blockDescription: (options: BlockTextOptions) => build({ ...options, type: 'blockDescription' }),
    blockInputSection: preset('Input'),
    blockOutputSection: preset('Output'),
    blockLogicSection: preset('Logic'),
    blockConstructorSection: preset('Constructor', { fieldDirection: 'column' }),
    blockMethodSection: preset('Method', { fieldDirection: 'column' }),
    blockPropertySection: preset('Property'),
  };
}
