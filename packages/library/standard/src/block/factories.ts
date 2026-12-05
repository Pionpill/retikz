import { createBlockBuilders } from './builders';
import { createBlock } from './composite';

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
