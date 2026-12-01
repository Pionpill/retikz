import type { CompileOptions } from '../reconciler/src';

/** 所有入口使用相同的字体度量，不引入宿主或异步资源 */
export const benchmarkCompileOptions: CompileOptions<never> = {
  measureText: (text, font) => ({
    width: (text.length * font.size) / 2,
    height: font.size,
    ascent: font.size * 0.8,
    descent: font.size * 0.2,
  }),
};
