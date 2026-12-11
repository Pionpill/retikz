import { getPathArrowPlacement } from '@retikz/core';
import type { PaintValue, Scene } from '@retikz/core';
import type { PerformanceTraceSink } from '@retikz/foundation';
import { RAD_TO_DEG } from '@retikz/math';

import {
  resolveSceneResourceMap,
  countScenePrimitiveOccurrences,
  RenderTracePhase,
  RenderTraceUnit,
} from '../../_shared';
import { createSvgAnimationCollector } from '../animation';
import { toSafeSvgToken } from '../safe-token';
import type { SvgNode } from '../types';
import { formatViewBox } from '../view-box';
import { buildClipDef } from './clip-defs';
import { buildPaintDef } from './paint-defs';
import type { SvgPrimitiveBuildContext } from './prim';
import { buildPrim, buildPrimitiveNodes } from './prim';
import { buildShadowDef, shadowHash } from './shadow-defs';

/** `buildSvgDocument` 与 `buildSvgFragment` 的构建配置 */
export type SvgDocumentOptions = {
  /**
   * 资源 ID 前缀，用于隔离同一页面中多个图表实例的 `<defs>` 资源与 `url(#...)` 引用
   * @description 相同场景配合相同前缀会生成完全一致的 ID（用于 SSR 与客户端水合对齐）
   */
  idPrefix: string;
  /** 根 `<svg>` 的默认字体族；文本图元自身指定的字体族优先 */
  defaultFontFamily?: string;
  /**
   * 是否输出声明式动画；为 `false` 时不生成 `<style>` 或交互动画数据，仅渲染静态原貌
   * @default true
   */
  animate?: boolean;
  /** 动画降级诊断回调（如无描边的 `pathDraw` 或未注册缓动）；省略时输出到 `console.warn` */
  onAnimationWarn?: (message: string) => void;
  /**
   * 静态截帧时刻（毫秒）；指定后将各动画轨道在该时刻的取值烘焙为静态属性，覆盖 `animate`
   * @description 适用于 SSR 封面帧、缩略图或静态截图
   */
  snapshotAt?: number;
  /** 性能统计回调，记录完整 SVG 文档构建访问的场景图元数量 */
  trace?: PerformanceTraceSink;
};

/**
 * 将场景构建为 SVG 内容节点列表（含可选 `<style>`、`<defs>` 与图元，不含外层 `<svg>`）
 * @description 适用于向已有 `<svg>` 容器挂载或自定义 `<svg>` 外壳的场景
 * @param scene 待渲染的场景对象
 * @param options ID 前缀、字体与动画等构建配置
 * @returns SVG 子节点描述数组
 */
export const buildSvgFragment = (scene: Scene, options: SvgDocumentOptions): Array<SvgNode> => {
  const safeIdPrefix = toSafeSvgToken(options.idPrefix);
  const resources = resolveSceneResourceMap(scene);

  // 给定 snapshotAt 时烘焙静态截帧，否则按 animate 开关决定是否收集动画
  const collector =
    options.snapshotAt !== undefined
      ? createSvgAnimationCollector({
          idPrefix: safeIdPrefix,

          onWarn: options.onAnimationWarn,
          snapshotAt: options.snapshotAt,
        })
      : options.animate === false
        ? undefined
        : createSvgAnimationCollector({
            idPrefix: safeIdPrefix,

            onWarn: options.onAnimationWarn,
          });
  const definitions = new Map<string, () => SvgNode>();
  const clipIdFor = (id: string): string => `retikz-clip-${safeIdPrefix}-${id}`;
  const contextFor = (
    hostId?: string,
    isResourceContent = false,
    contextStroke?: PaintValue,
  ): SvgPrimitiveBuildContext => {
    const suffix = hostId === undefined ? '' : `-host-${toSafeSvgToken(hostId)}`;
    const resourceContext = (): SvgPrimitiveBuildContext => contextFor(hostId, true, 'currentColor');
    return {
      hostId,
      contextStroke,
      isResourceContent,
      forPrimitive: isResourceContent ? undefined : primitive => contextFor(primitive.id ?? hostId),
      decorate: collector?.decorate,
      clipRefUrl: id => `url(#${clipIdFor(id)})`,
      arrowContentFor: primitive => {
        const children: Array<SvgNode> = [];
        for (const [spec, end] of [
          [primitive.arrowStart, 'start'],
          [primitive.arrowEnd, 'end'],
        ] as const) {
          if (!spec) continue;
          const placement = getPathArrowPlacement(primitive.commands, end);
          if (!placement) continue;
          const strokeWidth = primitive.strokeWidth ?? 1;
          const stroke =
            typeof primitive.stroke === 'object' && primitive.stroke.kind === 'contextStroke'
              ? contextStroke
              : primitive.stroke;
          children.push({
            tag: 'g',
            attrs: {
              transform: `translate(${placement.vertex[0]} ${placement.vertex[1]}) rotate(${placement.angle * RAD_TO_DEG}) scale(${(spec.markerWidth * strokeWidth) / spec.baseSize} ${(spec.markerHeight * strokeWidth) / spec.baseSize}) translate(${-spec.refX} ${-spec.baseSize / 2})`,
              ...(spec.opacity === undefined ? {} : { opacity: spec.opacity }),
            },
            children: spec.marker.map(child => buildPrim(child, contextFor(hostId, true, stroke ?? 'none'))),
          });
        }
        return children;
      },
      paintRefUrl: resourceId => {
        const resource = resources.get(resourceId);
        const id = `retikz-paint-${safeIdPrefix}-${resourceId}${resource?.kind === 'paint' && 'tile' in resource ? suffix : ''}`;
        if (resource?.kind === 'paint' && !definitions.has(id)) {
          definitions.set(id, () => buildPaintDef(resource, id, resourceContext()));
        }
        return `url(#${id})`;
      },
      shadowIdFor: shadow => {
        const id = `retikz-shadow-${safeIdPrefix}-${shadowHash(shadow)}`;
        if (!definitions.has(id)) definitions.set(id, () => buildShadowDef(shadow, id, scene.layout));
        return id;
      },
    };
  };
  const context = contextFor();
  for (const resource of resources.values()) {
    if (resource.kind === 'clip') {
      const id = clipIdFor(resource.id);
      definitions.set(id, () => buildClipDef(resource, id));
    }
  }
  let prims = buildPrimitiveNodes(scene.primitives, context);
  if (collector) prims = collector.wrapCamera(prims, scene);
  const definitionNodes: Array<SvgNode> = [];
  for (const build of definitions.values()) definitionNodes.push(build());
  const defs: SvgNode | undefined = definitionNodes.length
    ? { tag: 'defs', attrs: {}, children: definitionNodes }
    : undefined;
  const style = collector?.styleNode();

  // 子节点顺序：先 <style>（动画样式），再 <defs>（共享资源），最后场景图元
  const head: Array<SvgNode> = [];
  if (style) head.push(style);
  if (defs) head.push(defs);

  return [...head, ...prims];
};

/**
 * 将场景构建为完整的 `<svg>` 描述树（含 `viewBox`、`<defs>` 与全部图元）
 * @description `width`、`height`、`className` 等宿主属性由上层适配器自行附加
 * @param scene 待渲染的场景对象
 * @param options ID 前缀、字体与动画等构建配置
 * @returns 根 `<svg>` 描述节点
 */
export const buildSvgDocument = (scene: Scene, options: SvgDocumentOptions): SvgNode => {
  const document: SvgNode = {
    tag: 'svg',
    attrs: {
      viewBox: formatViewBox(scene.layout),
      ...(options.defaultFontFamily ? { 'font-family': options.defaultFontFamily } : {}),
    },
    children: buildSvgFragment(scene, options),
  };
  if (options.trace !== undefined) {
    const visited = countScenePrimitiveOccurrences(scene.primitives);
    try {
      options.trace({
        owner: 'kernel/render/svg',
        phase: RenderTracePhase.Commit,
        unit: RenderTraceUnit.ScenePrimitive,
        outcome: 'full',
        visited,
        reused: 0,
        changed: visited,
      });
    } catch {
      /* 观测失败不影响绘制结果 */
    }
  }

  return document;
};
