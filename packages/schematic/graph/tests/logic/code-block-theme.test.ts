import { DEFAULT_CANONICAL_THEME } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import * as Graph from '../../src';

describe('Graph 宿主主题错误', () => {
  it('保留主题回调的原因并拒绝缺失的样式注册', () => {
    const cause = new Error('theme failed');
    const definition = Graph.defineGraphTheme({
      name: 'custom',
      resolve: () => {
        throw cause;
      },
    });
    const theme = { ...DEFAULT_CANONICAL_THEME, name: 'custom' };

    expect(() => Graph.resolveGraphTheme(theme, new Map())).toThrow(Graph.RetikzGraphError);
    expect(() => Graph.resolveGraphTheme(theme, new Map([[definition.name, definition]]))).toThrow(
      expect.objectContaining({ cause }),
    );
  });
});
