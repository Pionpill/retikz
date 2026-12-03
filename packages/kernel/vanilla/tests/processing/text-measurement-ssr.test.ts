import { fallbackMeasurer } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { compileToScene } from '../../src';
import type { InputScene } from '../../src';

/**
 * 验证 node 环境下默认文字测量器降级到 fallbackMeasurer
 * @description vitest 配 `test.environment = 'node'` 无 document，getCtx 返回 null；canvas measureText 路径由 jsdom 单测覆盖
 */
describe('默认文字测量器 (SSR / node 环境降级路径)', () => {
  it('无 document 时与显式 fallbackMeasurer 编译结果完全一致', () => {
    const cases: Array<InputScene> = [
      {
        type: 'scene',
        children: [{ type: 'node', position: [0, 0], text: [{ segments: [{ text: 'hello' }], font: { size: 14 } }] }],
      },
      {
        type: 'scene',
        children: [{ type: 'node', position: [0, 0], text: [{ segments: [{ text: '' }], font: { size: 12 } }] }],
      },
      {
        type: 'scene',
        children: [
          { type: 'node', position: [0, 0], text: [{ segments: [{ text: 'a' }], font: { size: 16, weight: 700 } }] },
          {
            type: 'node',
            position: [40, 0],
            text: [{ segments: [{ text: 'abcdefghijklmnop' }], font: { size: 10, family: 'serif', style: 'italic' } }],
          },
        ],
      },
    ];

    for (const input of cases) {
      expect(compileToScene(input).scene).toEqual(
        compileToScene(input, { compile: { measureText: fallbackMeasurer } }).scene,
      );
    }
  });
});
