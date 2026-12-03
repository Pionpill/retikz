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
 * 解析 `#rgb` 或 `#rrggbb` 十六进制颜色为 sRGB 字节通道（`0..255`）
 * @description 仅接受不含透明度的十六进制颜色；其余格式返回 `null`
 * @param color 待解析的颜色字符串
 * @returns RGB 字节通道对象；非受支持十六进制格式返回 `null`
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
 * 根据渐变角度计算单位包围盒（`objectBoundingBox`）内经过中心 `(0.5, 0.5)` 的渐变线端点
 * @description `angle` 单位为度，屏幕坐标系下 `0°` 指向 `+x`（从左到右，默认值），`90°` 指向 `+y`（向下）。SVG 直接作为 `x1`/`y1`/`x2`/`y2` 使用，Canvas 按图元包围盒宽高与原点线性映射
 * @param angle 渐变方向角（度），省略时默认为 `0`
 * @returns 单位包围盒坐标系中的渐变起止端点
 */
export const gradientLineFromAngle = (angle: number | undefined): GradientLine => {
  const rad = ((angle ?? 0) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);

  return { x1: 0.5 - dx * 0.5, y1: 0.5 - dy * 0.5, x2: 0.5 + dx * 0.5, y2: 0.5 + dy * 0.5 };
};
