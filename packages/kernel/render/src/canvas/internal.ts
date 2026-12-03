import type { Scene } from '@retikz/core';

/**
 * 计算从场景坐标到 Canvas `setTransform` 的二维仿射矩阵（等比缩放、居中留边并乘以设备像素比）
 * @description 取宽高缩放比中较小者以保证整图完整可见，居中偏移后再乘以 `devicePixelRatio` 映射到位图像素
 * @param layout 场景布局边界
 * @param cssWidth 目标画布逻辑宽度（CSS 像素）
 * @param cssHeight 目标画布逻辑高度（CSS 像素）
 * @param devicePixelRatio 设备像素比
 * @returns 可直接传给 `ctx.setTransform(...)` 的 6 元仿射矩阵
 */
export const sceneFitMatrix = (
  layout: Scene['layout'],
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
): [number, number, number, number, number, number] => {
  const scale = Math.min(cssWidth / layout.width, cssHeight / layout.height);
  const offsetX = (cssWidth - layout.width * scale) / 2;
  const offsetY = (cssHeight - layout.height * scale) / 2;

  return [
    devicePixelRatio * scale,
    0,
    0,
    devicePixelRatio * scale,
    (offsetX - layout.x * scale) * devicePixelRatio,
    (offsetY - layout.y * scale) * devicePixelRatio,
  ];
};

/**
 * 颜色归一器工厂：用 scratch 2D context 把任意 CSS 颜色经 `fillStyle` 往返规范成可解析串（渐变 stop 烘焙 alpha 用）
 * @description 浏览器/napi 把 `fillStyle` 规范化后读回即得可解析串；非法色保留原值不变，用黑/白双哨兵探测、
 *   不一致则退回原串。`makeScratchCtx` 懒建一次复用（浏览器端 `document.createElement('canvas')`、
 *   node 端 `createCanvas(1,1)`）；返回 null（无 canvas 环境）时原样返回颜色。差异仅在 ctx 来源，故注入而非各写一份
 */
export const createCssColorNormalizer = (
  makeScratchCtx: () => CanvasRenderingContext2D | null,
): ((color: string) => string) => {
  let scratch: CanvasRenderingContext2D | null | undefined;
  return (color: string): string => {
    if (scratch === undefined) scratch = makeScratchCtx();
    if (!scratch) return color;

    scratch.fillStyle = '#000';
    scratch.fillStyle = color;
    const onBlack = scratch.fillStyle;
    scratch.fillStyle = '#fff';
    scratch.fillStyle = color;
    const onWhite = scratch.fillStyle;

    return onBlack === onWhite && typeof onBlack === 'string' ? onBlack : color;
  };
};
