import type { Lang } from '@/i18n';

export const scopeCoordinateProjectionI18n = {
  zh: {
    inverse: ['toLocal · 换局部坐标', '[100, 0] → [50, 0]'],
    add: ['叠加局部偏移', '[50, 0] + [10, 0] = [60, 0]'],
    offset: ['Scope 局部偏移', 'offset = [10, 0]'],
    forward: ['toWorld · 换回画布', '[60, 0] → [120, 0]'],
  },
  en: {
    inverse: ['toLocal · to local', '[100, 0] → [50, 0]'],
    add: ['Add local offset', '[50, 0] + [10, 0] = [60, 0]'],
    offset: ['Scope local offset', 'offset = [10, 0]'],
    forward: ['toWorld · back to world', '[60, 0] → [120, 0]'],
  },
} satisfies Record<Lang, Record<'inverse' | 'add' | 'offset' | 'forward', readonly [string, string]>>;
