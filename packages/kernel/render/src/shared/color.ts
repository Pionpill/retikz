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
