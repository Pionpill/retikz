import type { PathDefinitionConfig } from '@retikz/core';
import type { PathCommand, PathCompileResult, PathLabel, ScenePrimitive } from '@retikz/core';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';
import type { RibbonCapDefinition } from '../cap-types';
import type { RibbonWidthProfileDefinition } from '../profile-types';
import { resolveRibbonOptions, resolveRibbonWidth } from '../resolve';
import type { CanonicalRibbonPath } from '../resolve';
import type { IRRibbonLabel } from '../schema';
import { segmentsFromCommands, directionToSectionAxis, sampleAtDistance } from './centerline';
import { endpointLabelInput } from './endpoint-label';
import { boundaryOutlineCommands, outlineCommands, ribbonCrossSection, styledPrimitiveFromOutline } from './outline';
import type { RibbonEmitOptions, RibbonLike, RibbonSegment } from './types';
import { widthFunction, resolveSampleCount } from './width';

/** 已合并宿主默认配置并保留带状路径内外放置方式的标签配置 */
type CompiledRibbonLabel = PathLabel & Pick<IRRibbonLabel, 'placement'>;

/**
 * 归一化带状路径标签列表并补全宿主标签默认属性
 * @description 未显式指定 `side` 时，斜向标签或内置于带状区域内部的标签默认居中对齐（`'center'`），其余标签默认置于上方（`'top'`）
 * @param label 单个标签、标签数组或未配置
 * @param context 提供宿主标签解析服务的编译上下文
 * @returns 解析完成后的标签配置数组
 */
const labelsOf = (
  label: IRRibbonLabel | Array<IRRibbonLabel> | undefined,
  context: RibbonEmitOptions,
): Array<CompiledRibbonLabel> => {
  if (label === undefined) return [];
  const labels = Array.isArray(label) ? label : [label];
  return labels.map(({ placement, ...source }) => ({
    ...context.resolveHostLabel({
      ...source,
      side: source.side ?? (source.sloped === true || placement === 'inside' ? 'center' : 'top'),
    }),
    placement,
  }));
};

/**
 * 为每条沿路径标签采样中心线附着点、切向及相对带状边缘的法向偏移量
 * @description 根据对齐方式与标签所在侧计算中心线到对应边界的距离，再按 `placement` 决定向带状内部缩进或向外侧偏移
 * @param segments 按路径顺序排列的中心线段列表
 * @param totalLength 中心线总弧长
 * @param labels 已补全默认值的标签配置列表
 * @param widthAt 按归一化位置返回带宽的求值函数
 * @param endpointAxes 起终点显式端面轴向覆盖
 * @param align 带状区域相对中心线的对齐方式
 * @param round 输出坐标取整函数
 * @returns 与 `labels` 一一对应的采样位置、切向与侧向偏移结果数组
 */
const materializedSamples = (
  segments: ReadonlyArray<RibbonSegment>,
  totalLength: number,
  labels: ReadonlyArray<CompiledRibbonLabel>,
  widthAt: (offset: number) => number,
  endpointAxes: { start?: [number, number]; end?: [number, number] },
  align: 'center' | 'left' | 'right',
  round: (value: number) => number,
): Array<Readonly<{ point: [number, number]; tangent: [number, number]; sideOffset?: number }>> =>
  labels.map(label => {
    const offset = Math.max(0, Math.min(1, label.position));
    const sample = sampleAtDistance(segments, totalLength, offset * totalLength);
    const section = ribbonCrossSection({
      sample,
      offset,
      widthAt,
      endpointAxes,
      align,
      round,
    });

    const boundaryOffset =
      label.side === 'bottom'
        ? align === 'left'
          ? 0
          : align === 'right'
            ? section.width
            : section.width / 2
        : align === 'right'
          ? 0
          : align === 'left'
            ? section.width
            : section.width / 2;
    return {
      point: section.center,
      tangent: sample.tangent,
      sideOffset:
        label.placement === 'inside' ? Math.max(0, boundaryOffset - label.distance) : boundaryOffset + label.distance,
    };
  });

/**
 * 将闭合轮廓与沿路径标签组装为最终的路径编译结果
 * @param ribbon 已归一化的带状路径编译输入
 * @param outline 包含闭合轮廓命令与包围点集的轮廓结果
 * @param context 提供外观样式与宿主标签发射服务的编译上下文
 * @param labels 待发射的沿路径标签列表，默认空数组
 * @param samples 与标签一一对应的中心线采样结果列表，默认空数组
 * @returns 包含轮廓图元、标签图元及包围点集的编译结果
 */
const resultOf = (
  ribbon: RibbonLike,
  outline: { commands: Array<PathCommand>; points: Array<[number, number]> },
  context: RibbonEmitOptions,
  labels: ReadonlyArray<PathLabel> = [],
  samples: ReadonlyArray<Readonly<{ point: [number, number]; tangent: [number, number]; sideOffset?: number }>> = [],
): PathCompileResult => {
  const labelPrimitives: ReadonlyArray<ScenePrimitive> =
    labels.length === 0 ? [] : context.emitHostLabels({ labels, samples, sourcePath: ['kindOptions', 'label'] });
  return {
    primitives: [styledPrimitiveFromOutline(outline, context.appearance), ...labelPrimitives],
    boundsPoints: [...outline.points, ...samples.map(sample => sample.point)],
  };
};

/**
 * 将带状路径定义编译为可渲染的场景图元与包围盒点集
 * @description `boundary` 模式直接物化上下两条边界曲线并首尾封口；`centerline` 模式先物化中心线并解析宽度、
 * 采样密度与起终点端帽，生成带状闭合轮廓后再依次布局沿路径标签与端点边界标签
 * @param path 已通过 schema 解析的带状路径定义配置
 * @param context 宿主编译器提供的路径物化、坐标取整、外观样式与标签发射服务
 * @param profileRegistry 可用的宽度轮廓定义注册表
 * @param capRegistry 可用的端帽定义注册表
 * @returns 包含带状轮廓图元、标签图元及包围点集的编译结果
 * @throws 当中心线模式缺少 `children`、宽度轮廓或端帽未注册、或几何计算非法时抛出 `RetikzExtensionError`
 */
export const compileRibbonPath = (
  path: PathDefinitionConfig<CanonicalRibbonPath>,
  context: RibbonEmitOptions,
  profileRegistry: ReadonlyMap<string, RibbonWidthProfileDefinition>,
  capRegistry: ReadonlyMap<string, RibbonCapDefinition>,
): PathCompileResult | null => {
  const options = resolveRibbonOptions(path.kindOptions);
  const ribbon: RibbonLike = { ...path, ...options };

  if (ribbon.mode === 'boundary') {
    const outline = boundaryOutlineCommands({
      upper: context.materializePath({ children: ribbon.upper }),
      lower: context.materializePath({ children: ribbon.lower }),
    });

    return resultOf(ribbon, outline, context);
  }

  if (ribbon.children === undefined) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.PipelineInvariant,
      message: 'Centerline ribbon requires `children`.',
      details: { mode: ribbon.mode },
    });
  }

  const { segments, totalLength } = segmentsFromCommands({ commands: context.materializePath(), source: 'centerline' });
  const endpointAxes = {
    start: ribbon.start.direction === 'auto' ? undefined : directionToSectionAxis(ribbon.start.direction, 'start'),
    end: ribbon.end.direction === 'auto' ? undefined : directionToSectionAxis(ribbon.end.direction, 'end'),
  };
  const widthResolution = resolveRibbonWidth(ribbon.width, profileRegistry, 'path.kindOptions.width');
  const widthAt = widthFunction(widthResolution, totalLength);
  const sampleCount = resolveSampleCount(ribbon.sampling, totalLength);
  const stops = ribbon.width.kind === 'stops' ? ribbon.width.stops : [];
  const outline = outlineCommands({
    segments,
    totalLength,
    sampleCount,
    widthAt,
    endpointAxes,
    align: ribbon.align,
    startEndpointCap: ribbon.start.cap,
    endEndpointCap: ribbon.end.cap,
    capRegistry,
    widthBeforeEnd:
      ribbon.width.kind === 'stops' && ribbon.width.interpolation === 'step' && stops.at(-1)?.offset === 1
        ? stops.at(-2)?.value
        : undefined,
    featureOffsets: stops.map(stop => stop.offset),
    jumpOffsets:
      ribbon.width.kind === 'stops' && ribbon.width.interpolation === 'step' ? stops.map(stop => stop.offset) : [],
    round: context.round,
  });

  const labels = labelsOf(ribbon.label, context);
  const samples = materializedSamples(
    segments,
    totalLength,
    labels,
    widthAt,
    endpointAxes,
    ribbon.align,
    context.round,
  );
  const result = resultOf(ribbon, outline, context, labels, samples);
  const endpointLabels = context.emitBoundaryLabels([
    ...endpointLabelInput('start', ribbon.start, outline.start),
    ...endpointLabelInput('end', ribbon.end, outline.end),
  ]);

  return { ...result, primitives: [...result.primitives, ...endpointLabels] };
};
