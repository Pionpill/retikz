import { parseStaticCssColor } from '@retikz/foundation';

/** sRGB 字节通道（各 0..255） */
type RgbBytes = {
  /** 红色通道字节值，范围为 0 到 255 */
  r: number;
  /** 绿色通道字节值，范围为 0 到 255 */
  g: number;
  /** 蓝色通道字节值，范围为 0 到 255 */
  b: number;
};

/**
 * 解析 `#rgb` / `#rrggbb` hex 颜色串 → sRGB 字节通道（0..255）；非 hex（rgb()/命名色/oklch 等）返回 null
 * @description 只接受不带 alpha 的 hex 写法，由 Foundation 解析后换算到字节通道
 */
export const parseHexColor = (color: string): RgbBytes | null => {
  const value = color.trim();
  if (!value.startsWith('#') || (value.length !== 4 && value.length !== 7)) return null;

  const parsed = parseStaticCssColor(value);
  if (parsed === null) return null;

  return {
    r: Math.round(parsed.r * 255),
    g: Math.round(parsed.g * 255),
    b: Math.round(parsed.b * 255),
  };
};

/** 单位方框（objectBoundingBox，0..1）内的渐变线端点 */
type GradientLine = {
  /** 渐变起点在单位包围盒中的横坐标 */
  x1: number;
  /** 渐变起点在单位包围盒中的纵坐标 */
  y1: number;
  /** 渐变终点在单位包围盒中的横坐标 */
  x2: number;
  /** 渐变终点在单位包围盒中的纵坐标 */
  y2: number;
};

/**
 * 渐变角度 → objectBoundingBox 单位方框内、过中心 (0.5,0.5)、长度 1 的渐变线端点
 * @description angle 单位为度，polar 约定（0 = +x，90 = +y，屏幕 y-down）；缺省 0（左→右）。
 *   SVG 端直接用作 `x1/y1/x2/y2`（objectBoundingBox 坐标）；Canvas 端各分量乘 bbox 宽高再加 bbox 原点
 */
export const gradientLineFromAngle = (angle: number | undefined): GradientLine => {
  const rad = ((angle ?? 0) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);

  return { x1: 0.5 - dx * 0.5, y1: 0.5 - dy * 0.5, x2: 0.5 + dx * 0.5, y2: 0.5 + dy * 0.5 };
};
