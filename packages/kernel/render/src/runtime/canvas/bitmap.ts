import { computeDisplaySize } from '../../_shared';
import { renderToCanvas } from '../../canvas/dom';
import { RetikzRenderError, RetikzRenderErrorCode } from '../../error';
import type { InputRenderRuntimeConfig } from '../config';
import type { CanvasRendererImmutableOptions } from '../renderer';
import type { SceneRuntimeSnapshot } from '../scene-frame';
import type { CanvasAnimationFrame } from './animation';
import type { CanvasBounds, CanvasDisplayItem } from './display-list';
import { boundsIntersect } from './display-list';
import type { CanvasImageResolver } from './images';
import { prepareCanvasScene } from './scene';

/** Full 与 incremental bitmap 必须继承的宿主 CSS 绘制上下文 */
export type CanvasHostStyle = Readonly<{
  defaultFontFamily?: string;
  currentColor?: string;
}>;

/** 读取 host 当前的字体族与 currentColor，供离屏 bitmap 保持 full parity */
export const readCanvasHostStyle = (host: HTMLCanvasElement): CanvasHostStyle => {
  if (typeof getComputedStyle === 'undefined') return {};

  const style = getComputedStyle(host);
  const defaultFontFamily = style.fontFamily.trim();
  const currentColor = style.color.trim();

  return {
    ...(defaultFontFamily.length === 0 ? {} : { defaultFontFamily }),
    ...(currentColor.length === 0 ? {} : { currentColor }),
  };
};

/** Canvas transaction 的目标设备像素尺寸 */
type CanvasBitmapSize = Readonly<{ width: number; height: number }>;

export const resolvedDevicePixelRatio = (options: CanvasRendererImmutableOptions): number => {
  if (options.devicePixelRatio !== undefined) return options.devicePixelRatio;
  const ratio = globalThis.devicePixelRatio;
  return typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
};

/** 按 committed Scene 与 transaction config 解析目标设备像素尺寸 */
export const resolveCanvasBitmapSize = (
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  options: CanvasRendererImmutableOptions,
): CanvasBitmapSize => {
  const ratio = resolvedDevicePixelRatio(options);
  const size = computeDisplaySize(snapshot.scene.layout, config.canvas?.width, config.canvas?.height);

  return Object.freeze({
    width: Math.max(1, Math.round(size.width * ratio)),
    height: Math.max(1, Math.round(size.height * ratio)),
  });
};

/** 将完整 snapshot 绘制到目标尺寸的候选离屏 bitmap */
export const createBitmap = (
  host: HTMLCanvasElement,
  size: CanvasBitmapSize,
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  options: CanvasRendererImmutableOptions,
  hostStyle: CanvasHostStyle,
  time: number | undefined,
  animationFrame: CanvasAnimationFrame | undefined,
  getImage: CanvasImageResolver,
): HTMLCanvasElement => {
  const bitmap = host.ownerDocument.createElement('canvas');
  bitmap.width = size.width;
  bitmap.height = size.height;
  renderToCanvas(bitmap, animationFrame?.scene ?? prepareCanvasScene(snapshot), {
    devicePixelRatio: options.devicePixelRatio,
    time,
    ...(animationFrame === undefined ? {} : { rootAnimationTime: animationFrame.resolveRootAnimationTime(time ?? 0) }),
    ...(animationFrame === undefined
      ? {}
      : { resolvePrimAnimation: (id: string | undefined) => animationFrame.resolvePrimAnimation(id, time ?? 0) }),

    defaultFontFamily: hostStyle.defaultFontFamily,
    currentColor: hostStyle.currentColor,
    getImage,
  });

  return bitmap;
};

/** Canvas 增量事务使用的候选像素、回滚像素与设备像素区域 */
type CanvasDirtyBitmap = Readonly<{
  kind: 'dirty';
  /** 与 host 同尺寸、只在 dirty region 内物化候选像素的透明位图 */
  bitmap: HTMLCanvasElement;
  /** 只包含提交前 dirty region 像素的 region-size 回滚位图 */
  rollback: HTMLCanvasElement;
  /** 在 host 与 full-size bitmap 上使用的 device-pixel 坐标区域 */
  region: Readonly<{ x: number; y: number; width: number; height: number }>;
}>;

/** Canvas 增量事务的像素工作；完全离屏时只提交逻辑状态 */
type CanvasIncrementalBitmap =
  | CanvasDirtyBitmap
  | Readonly<{
      kind: 'offscreen';
    }>;

/** 只 staging dirty region，并按原 z-order 重放相交项 */
export const createIncrementalBitmap = (
  host: HTMLCanvasElement,
  committedBitmap: HTMLCanvasElement,
  snapshot: SceneRuntimeSnapshot,
  config: InputRenderRuntimeConfig,
  options: CanvasRendererImmutableOptions,
  hostStyle: CanvasHostStyle,
  time: number | undefined,
  animationFrame: CanvasAnimationFrame | undefined,
  getImage: CanvasImageResolver,
  update: Readonly<{ items: ReadonlyArray<CanvasDisplayItem>; dirty: CanvasBounds }>,
): CanvasIncrementalBitmap => {
  const ratio = resolvedDevicePixelRatio(options);
  const layout = snapshot.scene.layout;
  const cssWidth = host.width / ratio;
  const cssHeight = host.height / ratio;
  const scale = Math.min(cssWidth / layout.width, cssHeight / layout.height);
  const offsetX = (cssWidth - layout.width * scale) / 2;
  const offsetY = (cssHeight - layout.height * scale) / 2;
  const x = Math.floor((offsetX + (update.dirty.x - layout.x) * scale) * ratio) - 2;
  const y = Math.floor((offsetY + (update.dirty.y - layout.y) * scale) * ratio) - 2;
  const maxX = Math.ceil((offsetX + (update.dirty.x + update.dirty.width - layout.x) * scale) * ratio) + 2;
  const maxY = Math.ceil((offsetY + (update.dirty.y + update.dirty.height - layout.y) * scale) * ratio) + 2;
  const region = Object.freeze({
    x: Math.max(0, x),
    y: Math.max(0, y),
    width: Math.max(0, Math.min(host.width, maxX) - Math.max(0, x)),
    height: Math.max(0, Math.min(host.height, maxY) - Math.max(0, y)),
  });
  if (region.width === 0 || region.height === 0) {
    return Object.freeze({ kind: 'offscreen' });
  }

  const bitmap = host.ownerDocument.createElement('canvas');
  bitmap.width = host.width;
  bitmap.height = host.height;
  if (bitmap.getContext('2d') === null)
    throw new RetikzRenderError(
      RetikzRenderErrorCode.Runtime,
      'Canvas renderer cannot acquire an incremental 2D context',
    );

  // 以实际提交的设备像素区域反推 Scene 范围，包含取整和抗锯齿扩边内的相邻图元
  const repaintBounds = {
    x: layout.x + (region.x / ratio - offsetX) / scale,
    y: layout.y + (region.y / ratio - offsetY) / scale,
    width: region.width / (ratio * scale),
    height: region.height / (ratio * scale),
  };
  // 保持与全量相同的栅格化，只在复制位图到宿主时裁切
  const primitives = update.items
    .filter(item => boundsIntersect(item.bounds, repaintBounds))
    .map(item => item.primitive);
  renderToCanvas(
    bitmap,
    { ...snapshot.scene, primitives },
    {
      clear: false,
      devicePixelRatio: options.devicePixelRatio,
      time,
      ...(animationFrame === undefined
        ? {}
        : { rootAnimationTime: animationFrame.resolveRootAnimationTime(time ?? 0) }),
      ...(animationFrame === undefined
        ? {}
        : { resolvePrimAnimation: (id: string | undefined) => animationFrame.resolvePrimAnimation(id, time ?? 0) }),

      defaultFontFamily: hostStyle.defaultFontFamily,
      currentColor: hostStyle.currentColor,
      getImage,
    },
  );

  const rollback = host.ownerDocument.createElement('canvas');
  rollback.width = region.width;
  rollback.height = region.height;
  const rollbackContext = rollback.getContext('2d');
  if (rollbackContext === null)
    throw new RetikzRenderError(
      RetikzRenderErrorCode.Runtime,
      'Canvas renderer cannot capture the dirty rollback region',
    );

  rollbackContext.drawImage(
    committedBitmap,
    region.x,
    region.y,
    region.width,
    region.height,
    0,
    0,
    region.width,
    region.height,
  );

  return Object.freeze({ kind: 'dirty', bitmap, rollback, region });
};

/** 把候选 bitmap 同步交换到 host */
export const paintBitmap = (host: HTMLCanvasElement, bitmap: HTMLCanvasElement | undefined): void => {
  const context = host.getContext('2d');
  if (context === null)
    throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'Canvas renderer cannot acquire a 2D context');

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, host.width, host.height);
  if (bitmap !== undefined) context.drawImage(bitmap, 0, 0);
};

/** 把 full-size candidate 或 region-size rollback 的 dirty pixels 交换到目标 bitmap */
export const paintBitmapRegion = (
  target: HTMLCanvasElement,
  source: HTMLCanvasElement,
  region: CanvasDirtyBitmap['region'],
  sourceKind: 'full' | 'region',
): void => {
  const context = target.getContext('2d');
  if (context === null)
    throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'Canvas renderer cannot acquire a dirty 2D context');

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(region.x, region.y, region.width, region.height);
  const sourceX = sourceKind === 'full' ? region.x : 0;
  const sourceY = sourceKind === 'full' ? region.y : 0;
  context.drawImage(
    source,
    sourceX,
    sourceY,
    region.width,
    region.height,
    region.x,
    region.y,
    region.width,
    region.height,
  );
};

/** 捕获 host 当前像素，供 commit 中途失败时回滚 */
export const captureBitmap = (host: HTMLCanvasElement): HTMLCanvasElement => {
  const bitmap = host.ownerDocument.createElement('canvas');
  bitmap.width = host.width;
  bitmap.height = host.height;
  const context = bitmap.getContext('2d');
  if (context === null)
    throw new RetikzRenderError(RetikzRenderErrorCode.Runtime, 'Canvas renderer cannot capture the committed bitmap');

  context.drawImage(host, 0, 0);

  return bitmap;
};
