import { createBlockBuilders } from './builders';
import { createBlock } from './composite';

export * from './builders';
export * from './composite';
export * from './schema';
export { blockFieldShape } from './field-shape';
export * from './slots';
export type { BlockTextOptions } from './structure';
export const {
  block,
  blockHeader,
  blockTitle,
  blockDescription,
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
} = createBlockBuilders(createBlock);
