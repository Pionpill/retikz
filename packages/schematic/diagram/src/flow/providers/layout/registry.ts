import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { FlowLayoutCatalogEntry, FlowLayoutDefinition } from '../../contract';
import { BUILTIN_FLOW_LAYOUT_DEFINITIONS } from './definitions';
import { layeredFlowLayoutDefinition } from './layered';

/** 构建 Flow 布局注册表与目录时的扩展选项 */
export type FlowLayoutRegistryOptions = Readonly<{
  /**
   * 额外注册的自定义 Flow 布局定义；同名冲突时抛出错误
   * @default []
   */
  flowLayouts?: ReadonlyArray<FlowLayoutDefinition>;
  /**
   * 默认选用的 Flow 布局名称，须已注册
   * @default layeredFlowLayoutDefinition.name
   */
  defaultFlowLayout?: string;
}>;

/** 已校验的 Flow 布局注册表与当前默认布局定义 */
export type FlowLayoutRegistryResolution = Readonly<{
  /** 按名称索引的可用布局定义映射 */
  layouts: ReadonlyMap<string, FlowLayoutDefinition>;
  /** 当前编译采用的默认布局定义 */
  defaultLayout: FlowLayoutDefinition;
}>;

const invalidDefinition = (definition: FlowLayoutDefinition, reason: string, cause?: unknown): never => {
  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.ProviderDefinitionInvalid,
    message: `Flow Layout Definition '${definition.name}' is invalid: ${reason}`,
    details: { capability: 'flow-layout', key: definition.name, reason },
    cause,
  });
};

/** 校验单个 Flow 布局定义的名称、能力矩阵依赖关系与默认配置合法性 */
const resolveFlowLayoutDefinition = (definition: FlowLayoutDefinition): FlowLayoutDefinition => {
  if (!definition.name.trim() || !definition.description.trim())
    invalidDefinition(definition, 'name and description must be non-blank.');
  const assertUniqueValues = <T>(
    values: ReadonlyArray<T>,
    label: string,
    layoutDefinition: FlowLayoutDefinition,
  ): void => {
    if (values.length === 0) invalidDefinition(layoutDefinition, `${label} must not be empty.`);
    const unique = new Set(values);
    if (unique.size !== values.length) invalidDefinition(layoutDefinition, `${label} must not contain duplicates.`);
  };

  const assertFiniteNonNegative = (value: number, label: string, layoutDefinition: FlowLayoutDefinition): void => {
    if (!Number.isFinite(value) || value < 0)
      invalidDefinition(layoutDefinition, `${label} must be finite and non-negative.`);
  };

  const capabilities = definition.capabilities;
  const defaults = definition.defaults;

  if (capabilities.groupEndpoints && !capabilities.compoundScopes) {
    invalidDefinition(definition, 'groupEndpoints requires compoundScopes.');
  }

  if (capabilities.crossScopeRelations && !capabilities.compoundScopes) {
    invalidDefinition(definition, 'crossScopeRelations requires compoundScopes.');
  }

  assertUniqueValues(capabilities.relationDirections, 'relationDirections', definition);
  assertUniqueValues(
    capabilities.routing.map(item => item.kind),
    'routing',
    definition,
  );

  for (const item of capabilities.routing) {
    if (item.kind === 'curve' || item.kind === 'cubic') {
      assertUniqueValues(item.modes, 'routing modes', definition);
    }
  }

  assertUniqueValues(capabilities.placementKinds, 'placementKinds', definition);
  assertFiniteNonNegative(defaults.nodeGap, 'defaults.nodeGap', definition);
  assertFiniteNonNegative(defaults.rankGap, 'defaults.rankGap', definition);
  assertFiniteNonNegative(defaults.placementGap.horizontal, 'defaults.placementGap.horizontal', definition);
  assertFiniteNonNegative(defaults.placementGap.vertical, 'defaults.placementGap.vertical', definition);
  if (!capabilities.routing.some(item => item.kind === defaults.routing.kind)) {
    invalidDefinition(definition, 'defaults.routing.kind is not declared by routing.');
  }

  const supportsOrthogonal = capabilities.routing.some(
    ({ kind }) => kind === 'orthogonal' || kind === '-|' || kind === '|-',
  );
  const radius = defaults.routing.orthogonalCornerRadius;
  if (supportsOrthogonal !== (radius !== undefined)) {
    invalidDefinition(
      definition,
      'orthogonalCornerRadius must exist exactly when an axis-aligned routing kind is supported.',
    );
  }

  if (radius !== undefined) assertFiniteNonNegative(radius, 'defaults.routing.orthogonalCornerRadius', definition);

  return definition;
};

/**
 * 合并内置与自定义 Flow 布局定义并校验完整性，按对象引用去重后选定默认布局
 *
 * @param options 自定义布局列表与默认布局名称，默认仅包含内置布局并选用 `layered`
 * @returns 包含全部已注册布局映射与默认布局定义的解析结果
 * @throws {RetikzDiagramError} 定义无效时抛出 `DIAGRAM_PROVIDER_DEFINITION_INVALID`；同名冲突时抛出 `DIAGRAM_PROVIDER_DEFINITION_DUPLICATE`；默认布局未注册时抛出 `DIAGRAM_PROVIDER_DEFINITION_NOT_REGISTERED`
 */
export const resolveFlowLayoutRegistry = (options: FlowLayoutRegistryOptions = {}): FlowLayoutRegistryResolution => {
  const layouts = new Map<string, FlowLayoutDefinition>();

  for (const definition of [...BUILTIN_FLOW_LAYOUT_DEFINITIONS, ...(options.flowLayouts ?? [])]) {
    resolveFlowLayoutDefinition(definition);
    const existing = layouts.get(definition.name);
    if (existing === definition) continue;
    if (existing !== undefined) {
      throw new RetikzDiagramError({
        code: RetikzDiagramErrorCode.ProviderDefinitionDuplicate,
        message: `Flow Layout Definition '${definition.name}' is already registered.`,
        details: { capability: 'flow-layout', key: definition.name, availableKeys: [...layouts.keys()] },
      });
    }

    layouts.set(definition.name, definition);
  }

  const defaultName = options.defaultFlowLayout ?? layeredFlowLayoutDefinition.name;
  const defaultLayout = layouts.get(defaultName);
  if (defaultLayout === undefined) {
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.ProviderDefinitionNotRegistered,
      message: `Default Flow Layout '${defaultName}' is not registered.`,
      details: { capability: 'flow-layout', key: defaultName, availableKeys: [...layouts.keys()] },
    });
  }

  return { layouts, defaultLayout };
};

/**
 * 从当前生效的 Flow 布局注册表生成可 JSON 序列化的布局目录，供外部工具查询可用能力与默认配置
 *
 * @param options 自定义布局列表与默认布局名称；省略时列出内置布局并标记 `layered` 为默认
 * @returns 按内置优先、自定义在后的顺序排列的布局目录条目数组
 * @throws {RetikzDiagramError} 布局定义无效、名称冲突或默认布局未注册时抛出对应错误码
 */
export const createFlowLayoutCatalog = (
  options: FlowLayoutRegistryOptions = {},
): ReadonlyArray<FlowLayoutCatalogEntry> => {
  const resolved = resolveFlowLayoutRegistry(options);
  return [...resolved.layouts.values()].map(definition => ({
    name: definition.name,
    description: definition.description,
    capabilities: definition.capabilities,
    defaults: definition.defaults,
    isDefault: definition === resolved.defaultLayout,
  }));
};
