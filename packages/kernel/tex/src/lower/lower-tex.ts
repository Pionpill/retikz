import type { LoweredTex, TexLowerer } from '@retikz/core';

import type { MathJaxSvgEngine } from '../mathjax';
import { lowerMathJaxSvg } from '../svg';
import type { TexLoweringOptions, TexLoweringResult } from './types';

/**
 * 将同步 SVG 引擎适配为 Core `TexLowerer`，并按公式参数缓存确定性结果
 * @description 负责将 TeX 公式经引擎转为 SVG 后展开为字形路径并缓存结果，不负责引擎初始化或最终渲染
 * @param engine 提供同步 TeX 转 SVG 能力的引擎实例
 * @param options 控制转换失败诊断的可选配置
 * @returns 可注入编译配置的同步 `TexLowerer`；转换失败时返回 `null` 并触发 `onDiagnostic`（命中缓存的确定性失败也会再次触发诊断）
 * @example
 * ```ts
 * import { createLowerTex, createMathJaxEngine, MathJaxProfile } from '@retikz/tex';
 *
 * const engine = await createMathJaxEngine({ profile: MathJaxProfile.Math });
 * const lowerTex = createLowerTex(engine, {
 *   onDiagnostic: diagnostic => console.warn(diagnostic.message),
 * });
 * ```
 */
export const createLowerTex = (engine: MathJaxSvgEngine, options?: TexLoweringOptions): TexLowerer => {
  const cache = new Map<string, TexLoweringResult<LoweredTex>>();
  return (content, style) => {
    const key = JSON.stringify([style.fontSize, content.displayMode ?? false, content.tex]);
    const cached = cache.get(key);
    if (cached !== undefined) {
      if (!cached.ok) options?.onDiagnostic?.(cached.diagnostic);
      return cached.ok ? cached.value : null;
    }

    let result: TexLoweringResult<LoweredTex>;

    try {
      const svg = engine.convert(content.tex, { display: content.displayMode ?? false });
      if (svg.includes('data-mml-node="merror"')) {
        const message = /data-mjx-error=(["'])(.*?)\1/.exec(svg)?.[2] ?? 'MathJax returned an error node';
        result = {
          ok: false,
          diagnostic: { kind: 'mathjax-error', source: content.tex, message },
          cacheable: true,
        };
      } else {
        result = lowerMathJaxSvg(svg, style.fontSize, content.tex);
      }
    } catch (error) {
      result = {
        ok: false,
        diagnostic: {
          kind: 'engine-error',
          source: content.tex,
          message: error instanceof Error ? error.message : String(error),
        },
        cacheable: false,
      };
    }

    if (!result.ok) {
      options?.onDiagnostic?.(result.diagnostic);
      if (result.cacheable) cache.set(key, result);
      return null;
    }

    cache.set(key, result);

    return result.value;
  };
};
