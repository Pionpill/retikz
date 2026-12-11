import type {
  LabelChannelDelivery,
  AnyChannelDefinition,
  ChannelValue,
  ChannelDefinitionResolveContext,
  MarkChannels,
  NodeChannelDelivery,
  PathChannelDelivery,
  ScaleDescriptor,
  ScopeChannelDelivery,
} from '../../contract';
import { ChannelDefinitionKind, markProperty, labelEntries, labelEncodingBindings } from '../../contract';
import { RetikzPlotError } from '../../error';
import type { IRPlotMark, IRPlotLabelEncoding } from '../../schemas';
import { resolveMarkOperation } from '../mark';
import type { ChannelResolveContext } from './types';

/** 查找 legend / guide 消费的 channel definition；具体输出能力由 resolve owner 统一提供 */
export const resolveChannelDefinition = (
  channel: string,
  context: { channelRegistry: ReadonlyMap<string, AnyChannelDefinition> },
): AnyChannelDefinition | undefined => context.channelRegistry.get(channel);

/** 解析当前 mark 可消费的 channel definition，并组装 values/default/delivery/descriptor */
export const resolveMarkChannels = (mark: IRPlotMark, context: ChannelResolveContext): MarkChannels => {
  const assertChannelDelivery = (definition: AnyChannelDefinition): void => {
    if (
      (definition.kind === ChannelDefinitionKind.Scope ||
        definition.kind === ChannelDefinitionKind.Node ||
        definition.kind === ChannelDefinitionKind.Path) &&
      typeof definition.deliver !== 'function'
    ) {
      throw new RetikzPlotError(
        `plot: custom ${definition.kind} channel "${definition.channel}" must provide deliver (how its resolved value lands on the core ${definition.kind})`,
      );
    }
  };

  const operationResolution = resolveMarkOperation(mark, { registry: context.markRegistry });
  const operation = operationResolution.operation;
  const channelKinds = operationResolution.definition.channelKinds?.(operation as never);

  const structuredTargets = new Set([
    'position',
    'from',
    'steps',
    'to',
    'bounds',
    'closure',
    'source',
    'target',
    'geometry',
    'ribbon',
    'label',
    'opacity',
    'anchorId',
    'series',
    'order',
    'text',
  ]);
  for (const channel of Object.keys(mark.encodings ?? {})) {
    if (structuredTargets.has(channel)) continue;
    const definition = context.channelRegistry.get(channel);
    if (!definition) throw new RetikzPlotError(`plot: channel "${channel}" is not registered`);
    if (
      channelKinds !== undefined &&
      !context.channelRegistry.definitions.some(
        candidate => candidate.channel === channel && channelKinds.has(candidate.kind),
      )
    )
      throw new RetikzPlotError(`plot: mark "${mark.type}" does not consume channel "${channel}"`);
  }

  const values: Record<string, NonNullable<MarkChannels['values']>[string]> = {};
  const defaults: Record<string, NonNullable<MarkChannels['defaults']>[string]> = { color: context.defaultColor };
  const scopeDeliveries: Array<ScopeChannelDelivery> = [];
  const nodeDeliveries: Array<NodeChannelDelivery> = [];
  const pathDeliveries: Array<PathChannelDelivery> = [];
  const descriptors: Array<ScaleDescriptor> = [];

  const registerDescriptor = (descriptor: ScaleDescriptor | undefined): void => {
    if (descriptor === undefined) return;

    descriptors.push(
      descriptor.channel === 'shape' || descriptor.channel === 'size'
        ? {
            ...descriptor,
            ...(typeof defaults.fill === 'string'
              ? { defaultColor: defaults.fill }
              : { defaultColor: defaults.color as string }),
          }
        : descriptor,
    );
  };

  const definitionContext: ChannelDefinitionResolveContext = {
    resolveScaleMapping: context.resolveScaleMapping,
    node: context.node,
    rows: context.rows,
    model: context.model,
    resolveChannelScale: context.resolveChannelScale,
    resolveCategoryDomain: context.resolveCategoryDomain,
    resolveColorScheme: context.resolveColorScheme,
    ...(context.palette !== undefined ? { palette: context.palette } : {}),
  };
  const labelDeliveries: Array<LabelChannelDelivery> = [];
  const labelSource = mark.encodings?.label;
  const host = operationResolution.definition.labelHost;
  for (const [index, label] of labelEntries<IRPlotLabelEncoding>(labelSource).entries()) {
    for (const [target, binding] of labelEncodingBindings(label)) {
      const definition = context.channelRegistry.get(`label.${target}`);
      const location = `Mark "${mark.id ?? mark.type}" label[${index}].${target}`;
      if (definition?.kind !== ChannelDefinitionKind.Label)
        throw new RetikzPlotError(`${location}: label channel is not registered`);
      if (
        (channelKinds !== undefined && !channelKinds.has(ChannelDefinitionKind.Label)) ||
        host === undefined ||
        !definition.hosts.includes(host)
      )
        throw new RetikzPlotError(`${location}: unsupported label host`);
      try {
        const resolution = definition.resolve(definitionContext, binding, host, mark);
        labelDeliveries.push({
          index,
          apply: (output, row) => {
            try {
              const value = resolution.resolver(row);
              if (value === undefined) throw new RetikzPlotError('Missing label channel value');
              definition.deliver(output, value, host);
            } catch (cause) {
              throw new RetikzPlotError(`${location}: label channel delivery failed`, { cause });
            }
          },
        });
      } catch (cause) {
        throw new RetikzPlotError(`${location}: label channel resolution failed`, { cause });
      }
    }
  }

  for (const definition of context.channelRegistry.definitions) {
    assertChannelDelivery(definition);
    if (channelKinds !== undefined && !channelKinds.has(definition.kind)) continue;
    if (definition.kind === ChannelDefinitionKind.Mark) {
      const resolution = definition.resolve(definitionContext, mark);
      if (!resolution) continue;

      values[definition.channel] = resolution.resolver;
      if (resolution.defaultValue !== undefined) defaults[definition.channel] = resolution.defaultValue;
      registerDescriptor(resolution.descriptor);
      continue;
    }

    if (definition.kind === ChannelDefinitionKind.Scope) {
      const resolution = definition.resolve(definitionContext, mark);
      if (!resolution) continue;

      scopeDeliveries.push({
        channel: definition.channel,
        value: resolution.value,
        deliver: (scope, value, deliveryContext) => definition.deliver(scope, value as never, deliveryContext),
      });
      registerDescriptor(resolution.descriptor);
      continue;
    }

    if (definition.kind === ChannelDefinitionKind.Path) {
      const property = markProperty<ChannelValue>(mark, definition.channel);
      if (property !== undefined) {
        pathDeliveries.push({
          channel: definition.channel,
          resolver: () => property,
          deliver: (target, value, deliveryContext) => definition.deliver(target, value as never, deliveryContext),
        });
        continue;
      }
      const resolution = definition.resolve(definitionContext, mark);
      if (!resolution) continue;

      pathDeliveries.push({
        channel: definition.channel,
        resolver: resolution.resolver,
        deliver: (path, value, deliveryContext) => definition.deliver(path, value as never, deliveryContext),
      });
      registerDescriptor(resolution.descriptor);
      continue;
    }

    if (definition.kind !== ChannelDefinitionKind.Node) continue;
    const property = markProperty<ChannelValue>(mark, definition.channel);
    if (property !== undefined) {
      nodeDeliveries.push({
        channel: definition.channel,
        resolver: () => property,
        deliver: (target, value, deliveryContext) => definition.deliver(target, value as never, deliveryContext),
      });
      continue;
    }

    const resolution = definition.resolve(definitionContext, mark);
    if (!resolution) continue;

    nodeDeliveries.push({
      channel: definition.channel,
      resolver: row => (row === undefined ? undefined : resolution.resolver(row)),
      deliver: (node, value, deliveryContext) => definition.deliver(node, value as never, deliveryContext),
    });
    registerDescriptor(resolution.descriptor);
  }

  if (descriptors.some(descriptor => descriptor.channel === 'opacity')) {
    // 等待所有 paint 通道解析完成，避免 registry 顺序影响图例取色
    const colors = new Set<string>();
    for (const channel of ['color', 'fill', 'stroke']) {
      if (!Object.hasOwn(values, channel)) continue;
      const paintDescriptor = descriptors.find(descriptor => descriptor.channel === channel);
      for (const paint of paintDescriptor?.range ?? [defaults[channel]]) {
        if (paint === 'none') continue;
        colors.add(typeof paint === 'string' ? paint : 'currentColor');
      }
    }
    const color = colors.size === 0 ? context.defaultColor : colors.size === 1 ? [...colors][0] : 'currentColor';
    for (const [index, descriptor] of descriptors.entries()) {
      if (descriptor.channel === 'opacity') descriptors[index] = { ...descriptor, defaultColor: color };
    }
  }

  return { values, defaults, scopeDeliveries, nodeDeliveries, pathDeliveries, descriptors, labelDeliveries };
};
