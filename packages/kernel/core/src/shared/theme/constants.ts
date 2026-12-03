import type { ValueOf } from '@retikz/foundation';

/** Theme 明暗环境的闭合取值 */
export const ThemeMode = {
  Light: 'light',
  Dark: 'dark',
} as const;

export type ThemeMode = ValueOf<typeof ThemeMode>;
