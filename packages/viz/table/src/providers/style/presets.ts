import type { ThemeMode } from '@retikz/core';

import type { IRTableDefaults } from '../../schemas';
import { TableDefaultsSchema } from '../../schemas';
import { deepFreeze } from '../../shared';

const line = (stroke: string, width: number) => ({ kind: 'line' as const, stroke, width });

const presets: Readonly<Record<ThemeMode, IRTableDefaults>> = deepFreeze({
  light: TableDefaultsSchema.parse({
    defaultAppearance: {
      body: {
        background: { fill: '#ffffff', fillOpacity: 1 },
        content: {
          defaults: {
            style: { color: '#18181b' },
            node: {
              style: { font: { family: 'sans-serif', weight: 400 } },
              label: { font: { family: 'sans-serif', weight: 400 } },
            },
            path: { label: { font: { family: 'sans-serif', weight: 400 } } },
          },
        },
      },
      columnHeader: {
        background: { fill: '#ffffff', fillOpacity: 1 },
        content: {
          defaults: {
            style: { color: '#71717a' },
            node: {
              style: { font: { family: 'sans-serif', weight: 500 } },
              label: { font: { family: 'sans-serif', weight: 500 } },
            },
            path: { label: { font: { family: 'sans-serif', weight: 500 } } },
          },
        },
        borders: { bottom: line('#e4e4e7', 1) },
      },
    },
    layout: { borders: { horizontal: line('#e4e4e7', 1) } },
    defaultVisual: { sequential: ['#eff6ff', '#1d4ed8'] },
  }),
  dark: TableDefaultsSchema.parse({
    defaultAppearance: {
      body: {
        background: { fill: '#09090b', fillOpacity: 1 },
        content: {
          defaults: {
            style: { color: '#fafafa' },
            node: {
              style: { font: { family: 'sans-serif', weight: 400 } },
              label: { font: { family: 'sans-serif', weight: 400 } },
            },
            path: { label: { font: { family: 'sans-serif', weight: 400 } } },
          },
        },
      },
      columnHeader: {
        background: { fill: '#09090b', fillOpacity: 1 },
        content: {
          defaults: {
            style: { color: '#a1a1aa' },
            node: {
              style: { font: { family: 'sans-serif', weight: 500 } },
              label: { font: { family: 'sans-serif', weight: 500 } },
            },
            path: { label: { font: { family: 'sans-serif', weight: 500 } } },
          },
        },
        borders: { bottom: line('#27272a', 1) },
      },
    },
    layout: { borders: { horizontal: line('#27272a', 1) } },
    defaultVisual: { sequential: ['#172554', '#60a5fa'] },
  }),
});

/**
 * 克隆指定主题模式下的内置表格基线默认值
 *
 * @param mode 目标明暗主题模式
 * @returns 独立深拷贝后的表格默认样式片段
 */
export const cloneTableBaselineDefaults = (mode: ThemeMode): IRTableDefaults => structuredClone(presets[mode]);
