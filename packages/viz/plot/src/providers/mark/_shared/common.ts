import type {
  IRChild,
  IRPathLabel,
  IRNode,
  IRNodeDefault,
  IRNodeLabel,
  IRPaintValue,
  IRPath,
  IRScope,
} from '@retikz/core';
import type { DataRecord } from '@retikz/data';
import { readSourceIndex, readSourceIndices } from '@retikz/data';
import type { IRRibbonWidth } from '@retikz/extension';

import type {
  AnchorOwner,
  MarkInstance,
  ChannelValue,
  ChannelValueResolver,
  FieldCollector,
  MarkChannels,
  MarkLoweringContext,
  MarkProvenance,
} from '../../../contract';
import {
  labelEntries,
  labelEncodingBindings,
  ChannelDefinitionKind,
  datumMeta,
  markLayerId,
  markLayerMeta,
  markProperty,
  positionField,
  markPositionInputs,
  pathStepTargets,
  markChannelEncoding,
} from '../../../contract';
import { RetikzPlotError } from '../../../error';
import type {
  IRPlotLabelEncoding,
  IRPlotAnchorId,
  IRPlotChannel,
  IRPlotIntervalMark,
  IRPlotMark,
  IRPlotMarkPathLabel,
  IRPlotMarkNodeLabel,
  IRPlotPathMark,
  IRPlotPointMark,
} from '../../../schemas';
import { BUILTIN_NODE_CHANNELS, BUILTIN_PATH_CHANNELS, labelOf } from '../../channel';
import type { MarkDefinition } from '../types';

/** 折线默认描边宽度（user units） */
export const LINE_STROKE_WIDTH = 2;

/** 无 color 编码时的回退填充 */
export const DEFAULT_FILL = 'currentColor';

/** mark lowering 复用 Core 的颜色、主色权重与结构化 paint */
export type MarkPaint = IRPaintValue;

/**
 * 按通道名读取逐行视觉值解析器
 * @template T 调用方按已知通道契约读取的视觉值类型
 * @param channels 图元已解析的通道集合
 * @param channel 通道名称
 * @returns 逐行视觉值解析函数；未解析该通道时返回 `undefined`
 */
export const channelValueOf = <T extends ChannelValue>(
  channels: MarkChannels,
  channel: string,
): ChannelValueResolver<T> | undefined => channels.values?.[channel] as ChannelValueResolver<T> | undefined;

/**
 * 按通道名读取已解析的通道默认值
 * @template T 调用方按已知通道契约读取的默认视觉值类型
 * @param channels 图元已解析的通道集合
 * @param channel 通道名称
 * @returns 已解析的默认值；未设置时返回 `undefined`
 */
export const channelDefaultOf = <T extends ChannelValue>(channels: MarkChannels, channel: string): T | undefined =>
  channels.defaults?.[channel] as T | undefined;

/**
 * 将已就位节点按填充颜色分组，并为每组生成共享 `node` 默认样式的子 Scope
 * @param placed 带可选颜色的已就位节点列表
 * @param styleFor 根据分组填充色生成子 Scope 节点默认样式的工厂函数
 * @returns 按颜色分子 Scope 的外层图层 Scope
 */
export const colorGroupedScope = (
  placed: Array<{ color: string | undefined; node: IRNode }>,
  styleFor: (fill: string) => IRNodeDefault,
): IRScope => {
  const groups = new Map<string, Array<IRNode>>();

  for (const { color, node } of placed) {
    const fill = color ?? DEFAULT_FILL;
    const bucket = groups.get(fill);
    if (bucket) bucket.push(node);
    else groups.set(fill, [node]);
  }

  const children: Array<IRChild> = [...groups].map(([fill, nodes]) => ({
    type: 'scope',
    children: nodes,
    defaults: { node: styleFor(fill) },
  }));

  return { type: 'scope', children };
};

/**
 * 返回图元的常量透明度配置
 * @param opacity 图元属性中的透明度常量（标量或分因子对象）
 * @returns 原样返回传入的透明度配置
 */
export const constantMarkOpacity = (
  opacity: NonNullable<IRNodeDefault['style']>['opacity'],
): NonNullable<IRNodeDefault['style']>['opacity'] => {
  return opacity;
};

/**
 * 收集图元上未被字段编码覆盖、可提升为节点默认样式的描边与透明度常量
 * @param mark 图元声明
 * @returns 包含有效描边与透明度常量的节点默认样式片段
 */
export const constantNodeStyleOverrides = (mark: IRPlotMark): Partial<IRNodeDefault> => {
  const stroke = markProperty<MarkPaint>(mark, 'stroke');
  const strokeWidth = markProperty<number>(mark, 'strokeWidth');
  const opacity = Object.fromEntries(
    (['opacity', 'fillOpacity', 'strokeOpacity'] as const).flatMap((target, index) => {
      const value = markProperty<number>(mark, target);
      return value === undefined ? [] : [[['overall', 'fill', 'stroke'][index], value]];
    }),
  );

  return {
    style: {
      ...(stroke === undefined ? {} : { stroke }),
      ...(strokeWidth === undefined ? {} : { strokeWidth }),
      ...(Object.keys(opacity).length === 0 ? {} : { opacity }),
    },
  };
};

/**
 * 在来源追踪开启时为数据项节点或路径附加逐数据项 `meta` 与稳定 `id`
 * @template T Core 节点或路径类型
 * @param node 待装饰的 Core 节点或路径
 * @param row 当前数据行
 * @param transformedIndex 当前行在变换结果中的下标
 * @param markType 图元类型名
 * @param markProvenance 图元级来源追踪上下文；省略时原样返回 `node`
 * @param seriesValue 当前数据项所属的系列值
 * @returns 附加了来源元数据与数据项标识的副本，或未开启追踪时的原节点
 */
export const decorateDatum = <T extends IRNode | IRPath>(
  node: T,
  row: DataRecord,
  transformedIndex: number,
  markType: string,
  markProvenance: MarkProvenance | undefined,
  seriesValue: unknown,
): T => {
  if (!markProvenance) return node;

  const { context, markIndex, registerDatumId } = markProvenance;
  const decorated = { ...node };
  if (context.datumProvenance) {
    decorated.meta = datumMeta(
      context,
      markType,
      markIndex,
      transformedIndex,
      readSourceIndex(row),
      seriesValue,
      readSourceIndices(row),
    );
  }

  const datumId = registerDatumId?.(row);
  if (datumId !== undefined) decorated.id = datumId;

  return decorated;
};

type LabelText = IRNodeLabel['text'];

type MarkLabelFieldSource = string | IRPlotLabelEncoding | ReadonlyArray<string | IRPlotLabelEncoding> | undefined;

const omitDisplayFormat = <T extends { text?: unknown; displayFormat?: unknown }>(label: T): Omit<T, 'displayFormat'> =>
  Object.fromEntries(Object.entries(label).filter(([key]) => key !== 'displayFormat')) as Omit<T, 'displayFormat'>;

const textForLabel = (
  label: IRPlotMarkNodeLabel | IRPlotMarkPathLabel,
  row: DataRecord | undefined,
  labelResolver: ChannelValueResolver<LabelText> | undefined,
  index: number,
  field?: string,
): LabelText | undefined => {
  if (row === undefined) return label.text;
  if (index === 0 && labelResolver !== undefined) return labelResolver(row);
  return labelOf(label.text, row, undefined, undefined, field, label.displayFormat);
};

const collapseResolvedLabels = <T>(labels: Array<T>): T | Array<T> | undefined => {
  if (labels.length === 0) return undefined;
  return labels.length === 1 ? labels[0] : labels;
};

/**
 * 将图元的节点标签配置与字段编码解析为 Core 节点标签
 * @param labels 固定节点标签配置（字符串、单对象或数组）
 * @param row 当前数据行；独立实例为 `undefined`
 * @param labelResolver 首标签内容通道的逐行解析函数
 * @param encodings 标签字段编码配置
 * @param channels 已解析的图元通道集合（含标签叶子样式投递）
 * @returns 单个 Core 节点标签、标签数组或 `undefined`
 * @throws {RetikzPlotError} 当标签配置为 `placement: 'inside'` 且同时启用 `pin` 时抛出
 */
export const resolveNodeMarkLabels = (
  labels: string | IRPlotMarkNodeLabel | ReadonlyArray<string | IRPlotMarkNodeLabel> | undefined,
  row: DataRecord | undefined,
  labelResolver: ChannelValueResolver<LabelText> | undefined,
  encodings?: MarkLabelFieldSource,
  channels?: MarkChannels,
): IRNode['label'] | undefined => {
  const bindings = labelEntries(encodings);
  const hosts = labelEntries(labels);
  const resolved = Array.from(
    { length: Math.max(hosts.length, bindings.length) },
    (_, index) => hosts[index] ?? {},
  ).flatMap((label, index): Array<IRNodeLabel> => {
    const text = textForLabel(label, row, labelResolver, index, bindings[index]?.text);
    if (text === undefined) return [];
    const output: IRNodeLabel = { ...omitDisplayFormat(label), text };
    if (row !== undefined)
      for (const delivery of channels?.labelDeliveries ?? []) if (delivery.index === index) delivery.apply(output, row);
    if (output.placement === 'inside' && output.pin)
      throw new RetikzPlotError(`Node label[${index}] violates host constraints: pin requires outside placement`);
    return [output];
  });
  return collapseResolvedLabels(resolved);
};

/**
 * 将图元的路径标签配置与字段编码解析为 Core 路径标签
 * @param labels 固定路径标签配置（字符串、单对象或数组）
 * @param row 当前数据行；独立实例为 `undefined`
 * @param labelResolver 首标签内容通道的逐行解析函数
 * @param encodings 标签字段编码配置
 * @param channels 已解析的图元通道集合（含标签叶子样式投递）
 * @returns 单个 Core 路径标签、标签数组或 `undefined`
 */
export const resolveGeometryMarkLabels = (
  labels: string | IRPlotMarkPathLabel | ReadonlyArray<string | IRPlotMarkPathLabel> | undefined,
  row: DataRecord | undefined,
  labelResolver: ChannelValueResolver<LabelText> | undefined,
  encodings?: MarkLabelFieldSource,
  channels?: MarkChannels,
): IRPath['label'] | undefined => {
  const bindings = labelEntries(encodings);
  const hosts = labelEntries(labels);
  const resolved = Array.from(
    { length: Math.max(hosts.length, bindings.length) },
    (_, index) => hosts[index] ?? {},
  ).flatMap((label, index): Array<IRPathLabel> => {
    const text = textForLabel(label, row, labelResolver, index, bindings[index]?.text);
    if (text === undefined) return [];
    const output: IRPathLabel = { ...omitDisplayFormat(label), text };
    if (row !== undefined)
      for (const delivery of channels?.labelDeliveries ?? []) if (delivery.index === index) delivery.apply(output, row);

    return [output];
  });
  return collapseResolvedLabels(resolved);
};

type PositionEncodedMark = IRPlotPointMark | IRPlotPathMark | IRPlotIntervalMark;

/**
 * 当位置图元配置了标签且当前行解析出内容时，将 Core 节点标签挂载到数据项节点
 * @param node 待挂载标签的 Core 节点
 * @param mark 所属图元声明
 * @param row 当前数据行
 * @param labelResolver 首标签内容通道的逐行解析函数
 * @param channels 已解析的图元通道集合
 * @returns 挂载标签后的节点副本，或无标签内容时的原节点
 */
export const attachDatumLabel = (
  node: IRNode,
  mark: PositionEncodedMark,
  row: DataRecord,
  labelResolver: ChannelValueResolver<LabelText> | undefined,
  channels?: MarkChannels,
): IRNode => {
  if (mark.properties?.label === undefined && mark.encodings?.label === undefined) return node;

  const label = resolveNodeMarkLabels(
    mark.properties?.label as string | IRPlotMarkNodeLabel | ReadonlyArray<string | IRPlotMarkNodeLabel> | undefined,
    row,
    labelResolver,
    mark.encodings?.label,
    channels,
  );

  return label === undefined ? node : { ...node, label };
};

/**
 * 将已解析的逐行 Node 通道值原地写入单个 Core 节点
 * @param node 目标 Core 节点
 * @param mark 所属图元声明
 * @param row 当前数据行
 * @param channels 已解析的图元通道集合
 * @param nodeKind 当前节点的几何形态类别
 */
export const applyNodeChannelDeliveries = (
  node: IRNode,
  mark: IRPlotMark,
  row: DataRecord,
  channels: MarkChannels,
  nodeKind: 'pointGlyph' | 'pointText' | 'cell',
): void => {
  for (const entry of channels.nodeDeliveries ?? []) {
    const value = entry.resolver(row);
    if (value !== undefined) entry.deliver(node, value, { mark, row, nodeKind });
  }
};

/**
 * 将已解析的 Path 通道值及丝带宽度规则应用到单个 Core 路径
 * @param path 目标 Core 路径
 * @param mark 所属图元声明
 * @param row 当前数据行或代表行；独立实例为 `undefined`
 * @param channels 已解析的图元通道集合
 * @returns 应用通道与丝带配置后的 Core 路径
 * @throws {RetikzPlotError} 当丝带路径未能解析出有效宽度时抛出
 */
export const applyPathChannelDeliveries = (
  path: IRPath,
  mark: IRPlotMark,
  row: DataRecord | undefined,
  channels: MarkChannels,
): IRPath => {
  if (row !== undefined)
    for (const entry of channels.pathDeliveries ?? []) {
      const value = entry.resolver(row);
      if (value !== undefined) entry.deliver(path, value, { mark, row });
    }

  if (mark.type === 'path' && mark.properties?.kind === 'ribbon') {
    const options = mark.properties.ribbon;
    const sourceWidth = options?.width;
    const widthValue = row === undefined ? undefined : channelValueOf<number>(channels, 'ribbon.width')?.(row);
    const endValue = row === undefined ? undefined : channelValueOf<number>(channels, 'ribbon.endWidth')?.(row);
    let width: IRRibbonWidth;
    if (sourceWidth?.kind === 'taper') {
      width = { ...sourceWidth, start: widthValue ?? sourceWidth.start, end: endValue ?? sourceWidth.end };
    } else if (sourceWidth?.kind === 'profile' || sourceWidth?.kind === 'stops') {
      width = sourceWidth;
    } else {
      const start = widthValue ?? sourceWidth?.value;
      if (start === undefined) throw new RetikzPlotError(`Path ${mark.id ?? ''} ribbon width did not resolve`);
      width = endValue === undefined ? { kind: 'fixed', value: start } : { kind: 'taper', start, end: endValue };
    }
    const { label, ...host } = path;
    return { ...host, kind: 'ribbon', kindOptions: { ...options, width, ...(label === undefined ? {} : { label }) } };
  }

  return path;
};

/**
 * 为图元外层 Scope 挂载显式图元标识，并在开启来源追踪时补充合成 `id` 与图层来源 `meta`
 * @param layer 待包装的图元外层 Scope
 * @param mark 图元标识与类型信息
 * @param layerContext 图元来源追踪上下文或完整下沉上下文
 * @returns 补充了 `id` 与 `meta` 的图层 Scope
 */
export const attachMarkLayer = (
  layer: IRScope,
  mark: Pick<IRPlotMark, 'id' | 'type'>,
  layerContext: MarkProvenance | MarkLoweringContext | undefined,
): IRScope => {
  const markContext = layerContext !== undefined && 'context' in layerContext ? undefined : layerContext;
  const markProvenance =
    layerContext !== undefined && 'context' in layerContext ? layerContext : layerContext?.provenance;
  const explicitId =
    mark.id !== undefined && layerContext !== undefined
      ? markLayerId(markContext?.plotId ?? markProvenance?.context.plotId, mark.id, layerContext.markIndex)
      : undefined;
  if (!markProvenance) return explicitId === undefined ? layer : { ...layer, id: explicitId };

  const { context, markIndex } = markProvenance;
  const id = markLayerId(context.plotId, mark.id, markIndex);

  return {
    ...layer,
    ...(id !== undefined ? { id } : {}),
    meta: markLayerMeta(mark.type, markIndex),
  };
};

/**
 * 坐标系不支持某 mark 的统一 fail-loud 文案（含 mark.type / frame.type，便于定位）
 */
export const failLoudMessage = (markType: string, frameType: string): string =>
  `plot: ${markType} mark is not supported under the ${frameType} coordinate system (this coordinate system does not provide the geometry for ${markType} marks this round)`;

/**
 * 按真实实例身份为节点或完整路径登记并挂载稳定锚点 `id`
 * @template T Core 节点或路径类型
 * @param node 待挂载锚点的 Core 节点或路径
 * @param mark 所属图元声明
 * @param instance 当前图元实例身份
 * @param ctx 图元下沉上下文；未配置锚点规则或缺少锚点注册表时原样返回 `node`
 * @param role 可选的锚点角色名，用于区分同一目标上的多个锚点
 * @returns 挂载锚点 `id` 后的副本，或未启用锚点时的原对象
 */
export const attachMarkAnchor = <T extends IRNode | IRPath>(
  node: T,
  mark: PositionEncodedMark,
  instance: MarkInstance,
  ctx: MarkLoweringContext | undefined,
  role?: string,
): T => {
  if ((mark.properties?.anchorId === undefined && mark.encodings?.anchorId === undefined) || ctx?.anchors === undefined)
    return node;
  const owner: AnchorOwner = {
    markType: mark.type,
    markId: mark.id,
    markIndex: ctx.markIndex,
    role,
    ...(instance.kind === 'single' ? { kind: 'single' } : { kind: 'row', transformedIndex: instance.transformedIndex }),
  };
  const identity = ctx.anchors.identify(mark.properties?.anchorId ?? {}, instance, owner, mark.encodings?.anchorId);
  ctx.anchors.register(identity.id, owner);
  if (node.type === 'node') ctx.targets?.register(identity, owner, 'node');
  return { ...node, id: identity.id };
};

/**
 * 收集图元全部位置角色输入引用的数据字段
 * @param mark 位置类图元声明
 * @param fields 字段收集器
 */
export const collectPositionRoleFields = (mark: PositionEncodedMark, fields: FieldCollector): void => {
  for (const position of markPositionInputs(mark))
    for (const input of Object.values(position)) fields.addField(positionField(input));
};

/**
 * 收集图元编码中直接声明的视觉通道与丝带宽度字段
 * @param mark 位置类图元声明
 * @param fields 字段收集器
 */
export const collectEncodingChannelFields = (mark: PositionEncodedMark, fields: FieldCollector): void => {
  for (const [target, binding] of Object.entries(mark.encodings ?? {})) {
    if (target === 'ribbon') {
      if (mark.type === 'path') {
        fields.addChannel(mark.encodings.ribbon?.width);
        fields.addChannel(mark.encodings.ribbon?.endWidth);
      }
      continue;
    }
    if (['position', 'from', 'to', 'steps', 'opacity', 'label', 'bounds', 'closure'].includes(target)) continue;
    fields.addChannel(binding as IRPlotChannel | undefined);
  }
};

/**
 * 收集标签内容及已声明叶子样式编码引用的数据字段
 * @param label 标签字段编码来源（字符串简写、单对象或数组）
 * @param fields 字段收集器
 */
export const collectMarkLabelFields = (label: MarkLabelFieldSource, fields: FieldCollector): void => {
  for (const entry of labelEntries(label)) {
    fields.addField(entry.text);
    for (const [, binding] of labelEncodingBindings(entry)) fields.addChannel(binding);
  }
};

/**
 * 收集图元附属数据项标签引用的数据字段
 * @param mark 位置类图元声明
 * @param fields 字段收集器
 */
export const collectDatumLabelFields = (mark: PositionEncodedMark, fields: FieldCollector): void => {
  collectMarkLabelFields(mark.encodings?.label, fields);
};

/**
 * 收集锚点 `template` 中 `{field:...}` 占位符引用的源字段
 * @param anchorId 图元锚点标识配置
 * @param fields 字段收集器
 */
export const collectAnchorIdFields = (anchorId: IRPlotAnchorId | undefined, fields: FieldCollector): void => {
  if (anchorId === undefined) return;

  if (anchorId.template === undefined) return;

  for (const match of anchorId.template.matchAll(/\{field:([^}]+)\}/g)) fields.addField(match[1]);
};

/**
 * 收集位置类图元共用的位置、通道、标签、端点目标键及锚点字段依赖
 * @param mark 位置类图元声明
 * @param fields 字段收集器
 */
export const collectCommonEncodingFields = (mark: PositionEncodedMark, fields: FieldCollector): void => {
  if (mark.type === 'path' && mark.encodings.steps !== undefined)
    for (const step of mark.encodings.steps)
      for (const { target } of pathStepTargets(step))
        if ('mark' in target && 'field' in target.key) fields.addField(target.key.field);
  if (mark.type === 'path' && mark.encodings.from !== undefined)
    for (const endpoint of [mark.encodings.from, mark.encodings.to])
      if ('mark' in endpoint && 'field' in endpoint.key) fields.addField(endpoint.key.field);
  collectPositionRoleFields(mark, fields);
  collectEncodingChannelFields(mark, fields);
  collectDatumLabelFields(mark, fields);
  collectAnchorIdFields(mark.properties?.anchorId, fields);
  fields.addField(mark.encodings?.anchorId);
};

type ChannelDefinitionMap = Readonly<Record<string, { channel: string }>>;

/** 根据通道定义表收集图元中对应通道的字段引用 */
const collectChannelDefinitionFields = (
  mark: IRPlotMark,
  fields: FieldCollector,
  definitions: ChannelDefinitionMap,
): void => {
  for (const def of Object.values(definitions)) fields.addChannel(markChannelEncoding(mark, def.channel));
};

/**
 * 收集图元消费的内置 Node 通道字段
 * @param mark 图元声明
 * @param fields 字段收集器
 */
export const collectNodeChannelFields = (mark: IRPlotMark, fields: FieldCollector): void =>
  collectChannelDefinitionFields(mark, fields, BUILTIN_NODE_CHANNELS);

/**
 * 收集图元消费的内置 Path 通道字段
 * @param mark 图元声明
 * @param fields 字段收集器
 */
export const collectPathChannelFields = (mark: IRPlotMark, fields: FieldCollector): void =>
  collectChannelDefinitionFields(mark, fields, BUILTIN_PATH_CHANNELS);

/**
 * 返回 Node 类图元默认可消费的通道种类集合
 * @returns 包含 `Mark`、`Scope`、`Node`、`Label` 的通道种类集合
 */
export const nodeChannelKinds = (): ReturnType<NonNullable<MarkDefinition['channelKinds']>> =>
  new Set([
    ChannelDefinitionKind.Mark,
    ChannelDefinitionKind.Scope,
    ChannelDefinitionKind.Node,
    ChannelDefinitionKind.Label,
  ]);

/**
 * 返回 Path 类图元默认可消费的通道种类集合
 * @returns 包含 `Mark`、`Scope`、`Path`、`Label` 的通道种类集合
 */
export const pathChannelKinds = (): ReturnType<NonNullable<MarkDefinition['channelKinds']>> =>
  new Set([
    ChannelDefinitionKind.Mark,
    ChannelDefinitionKind.Scope,
    ChannelDefinitionKind.Path,
    ChannelDefinitionKind.Label,
  ]);
