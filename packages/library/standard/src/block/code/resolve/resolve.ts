import { pickDefined } from '@retikz/foundation';

import { BlockSchema } from '../../schema';
import type { IRCodeBlock } from '../schemas';

const shellKeys = BlockSchema.omit({ namespace: true, type: true, children: true }).keyof().options;

/** 只向生成的根 Block 传递公开的外框字段。 */
export const resolveCodeBlockSurface = (source: IRCodeBlock) => pickDefined(source, shellKeys);
