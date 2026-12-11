import type { resolveBoxSpacing } from '@retikz/core';

import type { IRSurface } from '..';

/** 已展开四边内边距并补齐溢出策略与圆角半径默认值的承托面板配置 */
export type CanonicalSurface = Omit<IRSurface, 'padding' | 'overflow' | 'cornerRadius'> &
  Required<Pick<IRSurface, 'overflow' | 'cornerRadius'>> & {
    /** 已展开为上、右、下、左四边独立数值的内容内边距 */
    padding: ReturnType<typeof resolveBoxSpacing>;
  };
