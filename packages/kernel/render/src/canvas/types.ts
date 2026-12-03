import type { PerformanceTraceSink } from '@retikz/foundation';

/**
 * Canvas 降级告警所涉及的功能类别
 * @todo 统一渲染降级告警: 让宿主用同一契约接收 SVG 与 Canvas 的降级告警
 */
export type CanvasFeature = 'paint' | 'clip' | 'animation';

/** Canvas renderer 降级告警 */
export type CanvasWarning = {
  /** 降级类别 */
  feature: CanvasFeature;
  /** 面向开发者的诊断信息 */
  message: string;
};

/**
 * 单个 prim 的动画解析结果（per-id 虚拟时钟产出）
 * @description `skip` 渲染 base 静止态（跳过全部 track）；`at` 按 `time` 求值，`includeNonAutoplay` 控制是否
 *   施加 manual / visible / onEvent 等非自动播 track（被 per-id play / restart 激活时为 true）
 */
export type PrimAnimationResolution =
  | {
      /** 跳过动画或在指定时刻采样的判别方式 */
      mode: 'skip';
    }
  | {
      /** 跳过动画或在指定时刻采样的判别方式 */
      mode: 'at';
      /** 用于动画采样的时间，单位为毫秒 */
      time: number;
      /** 是否连同未启用 autoplay 的动画一起采样 */
      includeNonAutoplay: boolean;
    };

/** Canvas Scene 绘制选项 */
export type DrawOptions = {
  /** 记录完整 Canvas draw 消费的 Scene primitive occurrence */
  trace?: PerformanceTraceSink;
  /** 接收未支持能力的诊断告警；缺省写入 `console.warn` */
  warnUnsupported?: (warning: CanvasWarning) => void;
  /** 文本 primitive 未指定 fontFamily 时的默认 CSS font-family */
  defaultFontFamily?: string;
  /**
   * `currentColor` 解析目标
   * @description canvas 是即时模式、无法从 DOM 继承 CSS `color`；`renderToCanvas` 读 `getComputedStyle(canvas).color`
   *   写入此项，drawScene 把颜色串 `currentColor` 解析为它（缺省不解析、保持原串）。修复主题反应 / 暗色模式
   */
  currentColor?: string;
  /**
   * image paint server 的图片获取器
   * @description canvas 同步绘制、无法 await 图片加载；调用方（如 React canvasHost）维护按 href 的图片缓存，
   *   返回已解码可绘制的 `CanvasImageSource`，未就绪返回 `null`（drawScene 本帧跳过、加载完由调用方触发重绘）。
   *   缺省（未提供）时 image 填充降级告警 paint
   */
  getImage?: (href: string) => CanvasImageSource | null;
  /**
   * pattern 与非均匀 gradient stroke 的离屏 2D context 工厂
   * @description paint server 需把 tile 或 objectBoundingBox gradient 纹理离屏渲染后 `createPattern`；
   *   canvas/OffscreenCanvas 创建依赖宿主环境，故由调用方（如 `renderToCanvas`）提供。返回指定宽高的 2D context，
   *   其 `.canvas` 作为 pattern 图源；缺省时 pattern 跳过，gradient stroke 发告警并使用原生近似
   */
  createOffscreen?: (width: number, height: number) => CanvasRenderingContext2D | null;
  /**
   * 把任意 CSS 颜色串归一成 hex / rgb(a)，供 Canvas 烘焙独立 opacity
   * @description canvas 的渐变 stop 与 shadowColor 都没有独立 opacity 通道，须把 alpha 烘焙进颜色串；而命名色
   *   （darkorange）/ hsl 等无法直接正则解析。drawScene 跑在 spy ctx 上无法解析 CSS 色，故归一由宿主注入：
   *   `renderToCanvas` 缺省用真实 canvas 的 `fillStyle` 往返（浏览器规范化为 `#rrggbb` / `rgba(...)`）。未提供时
   *   命名色的独立 opacity 按 best-effort 忽略
   */
  resolveCssColor?: (color: string) => string;
  /**
   * 动画绘制时刻（绝对时间，毫秒）
   * @description 传入时绘制该时刻的动画帧；省略时渲染静态原貌
   */
  time?: number;
  /** 场景根级镜头动画的独立时刻（毫秒）；省略时与 `time` 相同 */
  rootAnimationTime?: number;
  /**
   * 按元素 ID 解析单个图元的动画时刻与播放模式（用于按元素独立控制虚拟时钟）
   * @description 返回 `skip` 时跳过该元素全部轨道并渲染静态原貌；返回 `at` 时按指定时刻与是否包含非自动播轨道求值；省略时统一使用 `time` 且仅播放自动触发轨道
   */
  resolvePrimAnimation?: (id: string | undefined) => PrimAnimationResolution;
};
