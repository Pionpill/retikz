import { RetikzError } from '@retikz/foundation';
import { renderToSvgString } from '@retikz/render/svg';

import { isRetikzCliError, RetikzCliError, RetikzCliErrorCode } from './error.js';
import type { Diagnostic } from './error.js';
import { prepareDiagram } from './prepare.js';
import type { PreparedDiagram } from './prepare.js';

/** SVG 渲染结果 */
export interface RenderedSvg {
  /** 输出媒体类型 */
  mediaType: 'image/svg+xml';
  /** 完整 SVG 文本 */
  content: string;
  /** 渲染阶段收集的降级告警 */
  warnings: Array<Diagnostic>;
}

/** PNG 输出选项；不指定背景则保留透明通道 */
export interface PngOptions {
  /**
   * 导出像素倍率
   * @default 1
   */
  dpr?: number;
  /** 可选的背景填充色；省略时保持透明背景 */
  background?: string;
}

/** PNG 渲染结果 */
export interface RenderedPng {
  /** 输出媒体类型 */
  mediaType: 'image/png';
  /** PNG 二进制内容 */
  content: Uint8Array;
}

/** 渲染已准备的 Scene，不重新编译，也不决定输出路径 */
export const renderPrepared = ({ scene }: PreparedDiagram): RenderedSvg => {
  const warnings: Array<Diagnostic> = [];
  const raw = renderToSvgString(scene, {
    idPrefix: 'retikz',
    onAnimationWarn: message => {
      warnings.push({ code: 'SVG_ANIMATION_WARN', message });
    },
  });
  const content = /^<svg\b[^>]*\bxmlns=/.test(raw)
    ? raw
    : raw.replace(/^<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
  return { mediaType: 'image/svg+xml', content, warnings };
};

/** 校验并编译 Retikz JSON IR，返回完整 SVG 字符串 */
export const renderSvg = (input: unknown, theme?: 'light' | 'dark'): string =>
  renderPrepared(prepareDiagram(input, theme)).content;

/** 将已编译的 Scene 编码为 PNG；限制原生位图分配，不改变布局坐标 */
export const renderPng = async (
  { scene }: PreparedDiagram,
  { dpr = 1, background }: PngOptions = {},
): Promise<RenderedPng> => {
  if (!Number.isFinite(dpr) || dpr <= 0) {
    throw new RetikzCliError({
      code: RetikzCliErrorCode.PngOption,
      message: 'PNG DPR must be positive and finite.',
      details: { exitCode: 2, receiptCode: 'ARGUMENT' },
    });
  }
  if (background !== undefined && !background.trim()) {
    throw new RetikzCliError({
      code: RetikzCliErrorCode.PngOption,
      message: 'PNG background cannot be empty.',
      details: { exitCode: 2, receiptCode: 'ARGUMENT' },
    });
  }

  const { width, height } = scene.layout;
  const fitsBitmap = (scale: number) => {
    const w = Math.ceil(width * scale);
    const h = Math.ceil(height * scale);
    return w > 0 && h > 0 && w <= 16384 && h <= 16384 && w * h <= 16777216;
  };
  if (!fitsBitmap(dpr)) {
    const message = 'PNG dimensions must be positive, at most 16384 px per side and 16777216 pixels total.';
    if (fitsBitmap(1)) {
      throw new RetikzCliError({
        code: RetikzCliErrorCode.PngOption,
        message: message + ' Reduce DPR.',
        details: { exitCode: 2, receiptCode: 'ARGUMENT' },
      });
    }
    throw new RetikzCliError({
      code: RetikzCliErrorCode.Input,
      message,
      details: { diagnostics: [{ code: 'PNG_SIZE', message }], exitCode: 3 },
    });
  }

  const { renderSceneToImage } = await import('@retikz/render/canvas-node');
  try {
    const content = await renderSceneToImage(scene, {
      width,
      height,
      devicePixelRatio: dpr,
      background,
      format: 'png',
    });
    return { content, mediaType: 'image/png' };
  } catch (error) {
    if (
      error instanceof RetikzError &&
      error.code === 'RENDER_CANVAS_NODE_ERROR' &&
      error.details.reason === 'missing-peer'
    ) {
      throw new RetikzCliError({
        code: RetikzCliErrorCode.CanvasUnavailable,
        message: 'PNG requires a working @napi-rs/canvas installation.',
        details: { exitCode: 4, receiptCode: 'CANVAS_UNAVAILABLE' },
        cause: error,
      });
    }
    if (isRetikzCliError(error)) throw error;
    throw new RetikzCliError({
      code: RetikzCliErrorCode.Default,
      message: error instanceof Error ? error.message : String(error),
      details: { exitCode: 1, receiptCode: 'INTERNAL' },
      cause: error,
    });
  }
};
