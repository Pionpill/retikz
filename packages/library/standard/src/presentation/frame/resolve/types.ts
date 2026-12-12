import type { resolveBoxSpacing } from '@retikz/core';

import type { IRFrame } from '..';

/** 补齐默认值并展开四边内边距后的规范化画框配置 */
export type CanonicalFrame = Omit<IRFrame, 'padding' | 'border'> &
  Required<Pick<IRFrame, 'localNamespace' | 'boundingShape' | 'gap' | 'headerDirection'>> & {
    /** 已展开为上、右、下、左四边数值的外框内边距 */
    padding: ReturnType<typeof resolveBoxSpacing>;
    /** 已补齐默认描边样式的外框配置 */
    border: NonNullable<IRFrame['border']> & Required<Pick<NonNullable<IRFrame['border']>, 'style'>>;
  };
