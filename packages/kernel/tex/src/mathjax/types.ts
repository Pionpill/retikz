import type { MathJaxExtension, MathJaxProfile } from './constants';

/**
 * 同步 TeX 转 SVG 引擎接口
 * @description 定义 `createLowerTex` 所需的最小引擎契约：输入 TeX 字符串与显示模式，输出可供本包 SVG 转换器消费的标记
 */
export type MathJaxSvgEngine = {
  /** 将 TeX 公式源码与显示模式转换为受支持的 SVG 标记 */
  convert: (tex: string, options: { display: boolean }) => string;
};

/**
 * MathJax 引擎配置
 * @description 指定内置配置档及额外扩展，供 `createMathJaxEngine`、`createMathJaxLowerTex` 与 `useLowerTex` 初始化时使用
 */
export type MathJaxEngineOptions = {
  /**
   * 选择基础或数学扩展集合的内置配置档
   * @default 'base'
   */
  profile?: MathJaxProfile;
  /**
   * 在配置档之后追加的扩展，重复项会在初始化前去重
   * @default []
   */
  extensions?: Array<MathJaxExtension>;
};
