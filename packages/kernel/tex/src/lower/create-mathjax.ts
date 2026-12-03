import type { TexLowerer } from '@retikz/core';

import type { MathJaxEngineOptions } from '../mathjax';
import { createMathJaxEngine } from '../mathjax';
import { createLowerTex } from './lower-tex';
import type { TexLoweringOptions } from './types';

/**
 * 一步创建 MathJax 引擎与公式转换器的配置
 * @description 合并 `MathJaxEngineOptions` 的引擎配置与 `TexLoweringOptions` 的诊断回调，作为 `createMathJaxLowerTex` 的单一输入
 */
export type MathJaxLowerTexOptions = MathJaxEngineOptions & TexLoweringOptions;

/**
 * 异步初始化内置 MathJax 引擎并创建可注入 Core 的同步公式转换器
 * @description 自动加载可选依赖 `mathjax-full`、建立同步 SVG 引擎，并返回可直接传给编译配置的 `TexLowerer`。若应用需复用已有引擎实例，请改用 `createLowerTex`
 * @param options 同时控制 MathJax 配置档、扩展与转换诊断的可选配置
 * @returns 初始化完成后兑现为同步 `TexLowerer` 的 Promise
 * @throws 引擎初始化失败时先触发 `onDiagnostic`（`source` 为空字符串），再拒绝 Promise
 * @example
 * ```ts
 * import { createMathJaxLowerTex, MathJaxProfile } from '@retikz/tex';
 *
 * const lowerTex = await createMathJaxLowerTex({
 *   profile: MathJaxProfile.Math,
 *   onDiagnostic: diagnostic => console.warn(diagnostic.message),
 * });
 * ```
 */
export const createMathJaxLowerTex = async (options?: MathJaxLowerTexOptions): Promise<TexLowerer> => {
  try {
    const engine = await createMathJaxEngine({
      profile: options?.profile,
      extensions: options?.extensions,
    });
    return createLowerTex(engine, { onDiagnostic: options?.onDiagnostic });
  } catch (error) {
    options?.onDiagnostic?.({
      kind: 'engine-error',
      source: '',
      message: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
};
