import { describe, expect, it } from 'vitest';

import { defineTheme } from '../../src/contract';
import { RetikzCoreErrorCode } from '../../src/error';
import { DEFAULT_CANONICAL_THEME, resolveTheme } from '../../src/resolve/theme';
import { ThemeMode } from '../../src/shared';

describe('解决主题', () => {
  it('当稀疏选择器省略时继承父名称和模式', () => {
    const brand = defineTheme({
      name: 'brand-inheritance',
      resolve: ({ mode }) => ({
        semantic: {
          error: mode === ThemeMode.Dark ? '#ffaaaa' : '#aa0000',
          success: '#00aa00',
          warning: '#aaaa00',
          guide: '#666666',
        },
        categorical: ['#112233'],
      }),
    });
    const styles = new Map([[brand.name, brand]]);
    const parent = resolveTheme(
      DEFAULT_CANONICAL_THEME,
      { name: brand.name, mode: ThemeMode.Light },
      'scene.theme',
      styles,
    );
    const child = resolveTheme(parent, { mode: ThemeMode.Dark }, 'scene.children[0].theme', styles);

    expect(parent.name).toBe(brand.name);
    expect(child.name).toBe(brand.name);
    expect(child.mode).toBe(ThemeMode.Dark);
    expect(child.colors.semantic.error).toBe('#ffaaaa');
    expect(child).not.toBe(parent);
  });

  it('解析没有名称的显式模式的默认颜色', () => {
    const resolved = resolveTheme(DEFAULT_CANONICAL_THEME, { mode: ThemeMode.Dark }, 'scene.theme');

    expect(resolved).toMatchObject({
      mode: ThemeMode.Dark,
      colors: { categorical: expect.any(Array) },
    });
    expect(resolved).not.toHaveProperty('name');
    expect(Object.isFrozen(resolved)).toBe(true);
  });

  it('用所选模式解析注册名称', () => {
    const brand = defineTheme({
      name: 'brand',
      resolve: ({ mode }) => ({ semantic: { error: mode === ThemeMode.Dark ? '#ffaaaa' : '#aa0000' } }),
    });

    const resolved = resolveTheme(
      DEFAULT_CANONICAL_THEME,
      { name: 'brand', mode: ThemeMode.Dark },
      'scene.theme',
      new Map([[brand.name, brand]]),
    );

    expect(resolved).toMatchObject({ name: 'brand', mode: ThemeMode.Dark });
    expect(resolved.colors.semantic.error).toBe('#ffaaaa');
    expect(resolved.colors.semantic.success).toBe(
      resolveTheme(DEFAULT_CANONICAL_THEME, { mode: ThemeMode.Dark }, 'default.theme').colors.semantic.success,
    );
    expect(resolved.colors.categorical).toEqual(
      resolveTheme(DEFAULT_CANONICAL_THEME, { mode: ThemeMode.Dark }, 'default.theme').colors.categorical,
    );
    expect(Object.isFrozen(resolved.colors.semantic)).toBe(true);
  });

  it('仅替换明确提供的分类调色板', () => {
    const categorical: [string] = ['#112233'];
    const brand = defineTheme({ name: 'brand-palette', resolve: () => ({ categorical }) });
    const resolved = resolveTheme(
      DEFAULT_CANONICAL_THEME,
      { name: brand.name },
      'scene.theme',
      new Map([[brand.name, brand]]),
    );

    categorical[0] = '#mutated';

    expect(resolved.colors.categorical).toEqual(['#112233']);
    expect(resolved.colors.semantic).toEqual(DEFAULT_CANONICAL_THEME.colors.semantic);
    expect(Object.isFrozen(resolved.colors.categorical)).toBe(true);
  });

  it('当稀疏语义角色明确 undefined 时，使用默认模式', () => {
    const brand = defineTheme({ name: 'brand-undefined', resolve: () => ({ semantic: { guide: undefined } }) });
    const resolved = resolveTheme(
      DEFAULT_CANONICAL_THEME,
      { name: brand.name, mode: ThemeMode.Dark },
      'scene.theme',
      new Map([[brand.name, brand]]),
    );

    expect(resolved.colors.semantic.guide).toBe(
      resolveTheme(DEFAULT_CANONICAL_THEME, { mode: ThemeMode.Dark }, 'default.theme').colors.semantic.guide,
    );
  });

  it('包装主题名称回调异常而不替换其原因', () => {
    const cause = new Error('custom Theme name failed');
    const definition = defineTheme({
      name: 'throwing-name',
      resolve: () => {
        throw cause;
      },
    });

    expect(() =>
      resolveTheme(
        DEFAULT_CANONICAL_THEME,
        { name: definition.name },
        'scene.theme',
        new Map([[definition.name, definition]]),
      ),
    ).toThrowError(
      expect.objectContaining({
        code: RetikzCoreErrorCode.Resolve,
        cause,
      }),
    );
  });

  it('读取类型化回调的属性，并仅将已命名颜色投影到输出', () => {
    const definitions = [
      defineTheme({
        name: 'getter',
        resolve: () => ({
          get semantic() {
            return { error: '#aa0000' };
          },
        }),
      }),
      defineTheme({ name: 'symbol', resolve: () => ({ semantic: { error: '#aa0000' }, [Symbol('metadata')]: true }) }),
    ];
    for (const definition of definitions) {
      const resolved = resolveTheme(
        DEFAULT_CANONICAL_THEME,
        { name: definition.name },
        'scene.theme',
        new Map([[definition.name, definition]]),
      );
      expect(resolved.colors.semantic).toEqual({ ...DEFAULT_CANONICAL_THEME.colors.semantic, error: '#aa0000' });
      expect(Reflect.ownKeys(resolved.colors)).toEqual(['semantic', 'categorical']);
    }
  });

  it('当名称未注册时，选择器路径失败', () => {
    expect(() => resolveTheme(DEFAULT_CANONICAL_THEME, { name: 'missing' }, 'scope.theme')).toThrow(
      "Theme name 'missing' is not registered at scope.theme.",
    );
  });
});
