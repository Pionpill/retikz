import { assertFieldOrders, createDataView, resolveCategoryDomain } from '@retikz/data';

import type {
  AnyCoordinateDefinition,
  CoordinateFrame,
  DimensionRole,
  DomainPaddingScale,
  PositionScale,
} from '../../contract';
import { isBuiltinScaleOperation, markPositionInputs, readCoordinateScaleNames } from '../../contract';
import { RetikzPlotError } from '../../error';
import { createPositionChannelDefinitions, fixedRoleValue } from '../../providers';
import type {
  IRPlot,
  IRPlotAxisGuide,
  IRPlotChannel,
  IRPlotCoordinateOperation,
  IRPlotMark,
  IRPlotPositionInput,
  IRPlotScaleOperation,
} from '../../schemas';
import { BuiltinPlotMark, BuiltinPlotScale, PlotGuide } from '../../schemas';
import type { PointPaddingResolution } from '../scale';
import {
  assertBaselineScaleCompatible,
  assertScaleFieldCompatible,
  derivePositionScale,
  markDomainPaddingOf,
  resolveBuiltinPositionOperation,
  resolvePointPadding,
  resolvePositionScale,
  resolvePositionScaleContinuity,
  resolvePositionScalePolicy,
  resolvePositionMapping,
  domainPaddingScaleOf,
} from '../scale';
import { intervalBoundConsumesRoleChannel, createRoleDataAccess } from './role-data';
import type { CoordinateFrameResolution, CoordinateResolveContext, MarkDataView } from './types';

/** 查找当前 coordinate operation 对应的 definition，并集中报告未注册坐标系 */
export const resolveCoordinateDefinition = (
  operation: IRPlotCoordinateOperation,
  registry: CoordinateResolveContext['coordinateRegistry'],
): AnyCoordinateDefinition => {
  const definition = registry.get(operation.type);
  if (definition === undefined) {
    throw new RetikzPlotError(
      `plot: coordinate type "${operation.type}" is not registered; pass a CoordinateDefinition via options.definitions.coordinates`,
    );
  }

  return definition;
};

/**
 * 校验内置 mark 的 encoding key 是否属于当前坐标系角色
 * @description schema 允许未知 key 承载自定义坐标系位置角色；lowering 必须按 active CoordinateDefinition.roles
 *   fail-loud，避免把 `size` / `opacity` 这类拼错或误放进 encoding 的字段静默当成无效位置角色
 */
const assertKnownPositionEncodingRoles = (
  coordinateType: string,
  roles: ReadonlyArray<DimensionRole>,
  marks: ReadonlyArray<IRPlotMark>,
): void => {
  const roleSet = new Set<string>(roles);

  for (const mark of marks) {
    const encoding = Object.assign({}, ...markPositionInputs(mark));
    const properties =
      mark.properties !== undefined && 'position' in mark.properties ? (mark.properties.position ?? {}) : {};

    for (const key of new Set([...Object.keys(encoding ?? {}), ...Object.keys(properties)])) {
      if (!roleSet.has(key)) {
        throw new RetikzPlotError(
          `plot: ${coordinateType} coordinate system does not support encoding role "${key}" on ${mark.type} marks (valid roles: ${roles.join(', ')})`,
        );
      }
    }
  }
};

/**
 * 按坐标系合法集校验每根 axis guide 的 dimension
 * @description 非法 dimension（如 cartesian 下 'angle'）fail-loud，给出清晰错误
 */
const assertValidGuideDimensions = (
  coordinateType: string,
  roles: ReadonlyArray<DimensionRole>,
  axisGuides: Array<IRPlotAxisGuide>,
): void => {
  const valid = roles;

  for (const guide of axisGuides) {
    if (!valid.includes(guide.dimension)) {
      throw new RetikzPlotError(
        `plot: ${coordinateType} coordinate system does not support axis dimension "${guide.dimension}" (valid dimensions: ${valid.join(', ')})`,
      );
    }
  }
};

/**
 * 按坐标系必填角色集校验每个位置 mark 的 encoding
 * @description sector 无位置通道（角度来自累积界）→ 跳过；其余 mark 缺任一必填角色通道 → fail-loud
 */
const assertRequiredPositionChannels = (
  coordinateType: string,
  roles: ReadonlyArray<DimensionRole>,
  marks: ReadonlyArray<IRPlotMark>,
): void => {
  const required = roles;

  for (const mark of marks) {
    // interval：band / span bounds 需对应 encoding 位置通道；extent（字段区间）/ full（满域）从字段 / 坐标系取位置，豁免该角色
    if (mark.type === BuiltinPlotMark.Interval) {
      const encoding = (mark.encodings?.position ?? {}) as Record<string, IRPlotPositionInput | undefined>;

      for (const channel of required) {
        if (!intervalBoundConsumesRoleChannel(mark, channel)) continue;
        if (encoding[channel] === undefined && fixedRoleValue(mark, channel) === undefined) {
          throw new RetikzPlotError(
            `plot: ${coordinateType} coordinate system requires the "${channel}" position channel on ${mark.type} marks, but it is missing`,
          );
        }
      }
      continue;
    }

    for (const encoding of markPositionInputs(mark)) {
      for (const channel of required) {
        if (encoding[channel] === undefined)
          throw new RetikzPlotError('Coordinate ' + coordinateType + ' requires position role ' + channel);
      }
    }
  }
};

/**
 * 按坐标系解析出 mark / guide 共用的投影帧 + 下沉 guide 层
 * @description cartesian：x/y 角色绑 x/y scale、走 plotArea + 直线轴；polar：angle/radius 角色、走 polar layout + 弧 / 辐条轴。
 *   抽成纯函数使 mark 下沉与 locator 共用同一投影，杜绝两套投影漂移
 */
export const resolveCoordinateFrame = (
  source: IRPlot,
  context: CoordinateResolveContext,
): CoordinateFrameResolution => {
  const {
    rows,
    model,
    width,
    height,
    fontSize,
    labelGap,
    margin,
    layoutReserve,
    plotAreaOverride,
    roleRangeOverrides,
    guideRoleRangeOverrides,
    scaleRegistry,
    provenance,
    coordinateRegistry,
    lowerGuide,
    lowerCustomAxis,
    markDataViews: providedMarkDataViews,
    fieldOrderRegistry,
    roleMarkDataViews,
    coordinate,
    markRegistry,
    markPadding,
    paddingMarkDataViews,
    domainPaddingScope,
    legendReserve,
    textMeasurer,
    resolveGuideTicks,
    resolveVisibleGuideTicks,
  } = context;
  const node = source;
  const rootDataView = createDataView(rows, model);
  const markDataViews =
    providedMarkDataViews ?? node.marks.map((mark, markIndex) => ({ markIndex, mark, dataView: rootDataView }));
  assertFieldOrders(model, fieldOrderRegistry);
  for (const entry of markDataViews) assertFieldOrders(entry.dataView.model, fieldOrderRegistry);
  const markDataViewsForRole = (role: DimensionRole): Array<MarkDataView> => roleMarkDataViews?.[role] ?? markDataViews;
  const coordinateOperation = coordinate ?? node.coordinate;
  if (coordinateOperation === undefined) {
    throw new RetikzPlotError('plot: default coordinate view is not registered');
  }

  const coordinateDefinition = resolveCoordinateDefinition(coordinateOperation, coordinateRegistry);
  const roles = coordinateDefinition.roles;
  const axisGuides = (node.guides ?? []).filter((guide): guide is IRPlotAxisGuide => guide.type === PlotGuide.Axis);
  const scaleByName = new Map(node.scales.map(scale => [scale.name, scale] as const));
  const positionChannels = createPositionChannelDefinitions(roles, context.channels);

  // 建 frame 前校验：guide 维度按坐标系合法集校验 + mark 必填位置角色校验，均 fail-loud。
  assertValidGuideDimensions(coordinateOperation.type, roles, axisGuides);
  assertKnownPositionEncodingRoles(coordinateOperation.type, roles, node.marks);
  assertRequiredPositionChannels(coordinateOperation.type, roles, node.marks);

  const { collectValues, collectAxisTicks, roleFieldTypes, resolveRoleOrder } = createRoleDataAccess(
    node,
    rows,
    markRegistry,
    markDataViewsForRole,
  );

  // 解析角色 scale：显式绑定 → 查表（未声明仍抛，typo 守卫）+ 对该 role **全部**字段做兼容校验；
  //   省略 → 按字段类型派生（要求该 role 字段类型一致，混类型 fail-loud）。兼容校验只对「声明 model 的类型」生效。
  const resolveScaleForRole = (
    role: DimensionRole,
    scaleName: string | undefined,
    pick: (mark: IRPlotMark) => IRPlotChannel | undefined,
    values: Array<unknown>,
  ): IRPlotScaleOperation => {
    const types = roleFieldTypes(role);

    // 解析该 role 有效 order 并检查顺序冲突，无论 scale 显式与否都先校验
    const order = resolveRoleOrder(role);
    let def: IRPlotScaleOperation;
    if (scaleName !== undefined) {
      const found = scaleByName.get(scaleName);
      if (!found) throw new RetikzPlotError(`plot: coordinate.${role} references unknown scale "${scaleName}"`);
      if (node.data.model !== undefined) {
        for (const type of types)
          assertScaleFieldCompatible(role, found.type, type, scaleName, {
            registry: scaleRegistry,
            channels: context.channels,
            role,
          });
      }

      def = found;
    } else {
      const distinct = [...new Set(types)];
      if (distinct.length > 1) {
        throw new RetikzPlotError(
          `plot: coordinate.${role} omitted but its bound fields have mixed types [${distinct.join(', ')}]; declare an explicit scale`,
        );
      }

      def = derivePositionScale(distinct[0], `__${role}`);
    }

    // order 注入：仅当字段有非默认 order 且该 scale 是内置 band/point 且 domain 未显式给（显式 domain 优先、压过 order）
    if (
      order !== undefined &&
      isBuiltinScaleOperation(def) &&
      (def.type === BuiltinPlotScale.Band || def.type === BuiltinPlotScale.Point) &&
      def.domain === undefined
    ) {
      return { ...def, domain: resolveCategoryDomain(values, order, fieldOrderRegistry) };
    }

    return def;
  };

  const roleChannelOf = (role: DimensionRole) => {
    const def = positionChannels.get(role);
    if (def === undefined) {
      throw new RetikzPlotError(
        `plot: ${coordinateOperation.type} coordinate system does not support encoding role "${role}" (valid roles: ${roles.join(', ')})`,
      );
    }

    return def.pickWithOptions();
  };

  const automaticPadding = new Map<string, PointPaddingResolution>();
  const roleByScale = new WeakMap<IRPlotScaleOperation, DimensionRole>();
  const resolveScaleWithPadding = (
    role: DimensionRole,
    scaleName: string | undefined,
    values: Array<unknown>,
  ): IRPlotScaleOperation => {
    const operation = resolveScaleForRole(role, scaleName, roleChannelOf(role), values);
    const explicit = 'domainPadding' in operation ? operation.domainPadding : undefined;
    if (
      typeof explicit === 'number' ||
      (explicit !== undefined &&
        (explicit.kind === 'ratio' ||
          explicit.kind === 'mark' ||
          (explicit.lower !== undefined && explicit.upper !== undefined)))
    ) {
      return operation;
    }

    const rawRange = 'range' in operation ? operation.range : undefined;
    const cartesian = coordinateOperation.type === 'cartesian2D' || coordinateOperation.type === 'cartesian1D';
    const increasing =
      Array.isArray(rawRange) && typeof rawRange[0] === 'number' && typeof rawRange[1] === 'number'
        ? rawRange[1] >= rawRange[0]
        : !(cartesian && role === 'y');

    const automatic = resolvePointPadding(
      markDataViewsForRole(role),
      node.scales,
      role,
      cartesian,
      increasing,
      resolvePositionScaleContinuity(operation, {
        registry: scaleRegistry,
        channels: context.channels,
        role,
      }) === 'continuous',
      context.markPadding?.maximumRadiusOf,
    );
    automaticPadding.set(role, automatic);

    const scaleDefinition = resolvePositionScalePolicy(operation.type, {
      registry: scaleRegistry,
      channels: context.channels,
      role,
    });
    if (
      automatic.points.length > 0 ||
      ((automatic.minimum.lower > 0 || automatic.minimum.upper > 0) &&
        coordinateDefinition.domainPadding?.roles.includes(role) &&
        scaleDefinition !== undefined)
    ) {
      return {
        ...operation,
        domainPadding: {
          kind: 'mark',
          marks: [],
          ...(explicit?.lower === undefined ? {} : { lower: explicit.lower }),
          ...(explicit?.upper === undefined ? {} : { upper: explicit.upper }),
        },
      };
    }

    if (automatic.minimum.lower === 0 && automatic.minimum.upper === 0) return operation;

    return {
      ...operation,
      domainPadding: {
        kind: 'range',
        lower: explicit?.lower ?? automatic.minimum.lower,
        upper: explicit?.upper ?? automatic.minimum.upper,
      },
    };
  };

  // 由 coordinateDefinition.resolve 产出后回填，供惰性 domainPadding samples() 在求值期读取
  const paddingFrameRef: { current?: CoordinateFrame } = {};
  const requirePaddingFrame = (): CoordinateFrame => {
    if (paddingFrameRef.current === undefined) {
      throw new RetikzPlotError(
        `plot: coordinate "${coordinateOperation.type}" sampled domainPadding before its frame was resolved`,
      );
    }

    return paddingFrameRef.current;
  };

  const resolveScaleForDefinitionRole = (
    role: DimensionRole,
    scaleName: string | undefined,
    values: Array<unknown>,
  ): IRPlotScaleOperation => {
    // 同一 Source 尺度可用于多个角色，各角色拥有独立的输出方向和范围
    const operation = { ...resolveScaleWithPadding(role, scaleName, values) };
    roleByScale.set(operation, role);
    return operation;
  };

  const paddedScales = new Map<string, PositionScale>();
  const parsedCoordinateOperation = coordinateDefinition.schema.parse(coordinateOperation) as IRPlotCoordinateOperation;
  const coordinateScaleNames = readCoordinateScaleNames(coordinateDefinition, parsedCoordinateOperation);
  const hasMarkPadding = roles.some(role => {
    const values = collectValues(role, undefined, role === 'y');
    const scale = resolveScaleForDefinitionRole(role, coordinateScaleNames[role], values);
    return markDomainPaddingOf(scale) !== undefined;
  });
  const mappingsByRole = new Map<string, DomainPaddingScale>();
  if (hasMarkPadding) {
    if (markPadding === undefined || coordinateDefinition.domainPadding === undefined) {
      throw new RetikzPlotError(`coordinate "${coordinateOperation.type}" has no mark domainPadding capability`);
    }

    for (const role of roles) {
      if (!coordinateDefinition.domainPadding.roles.includes(role))
        throw new RetikzPlotError(`coordinate role "${role}" does not support mark domainPadding`);

      const values = collectValues(role, role === 'x' ? 'primary' : 'secondary', role === 'y');
      const scaleName = coordinateScaleNames[role];
      const operation = resolveScaleForDefinitionRole(
        role,
        typeof scaleName === 'string' ? scaleName : undefined,
        values,
      );
      const definition = resolvePositionScalePolicy(operation.type, {
        registry: scaleRegistry,
        channels: context.channels,
        role,
      });
      if (definition === undefined) {
        throw new RetikzPlotError(`scale "${operation.name}" does not support mark domainPadding`);
      }

      const positionPolicy = definition;
      const group = markPadding.groupOf(operation.name, role, markDataViewsForRole(role));
      mappingsByRole.set(
        role,
        markPadding.mappingOf(group, () => {
          const effective = resolveBuiltinPositionOperation({ ...operation, domainPadding: undefined }, values, [0, 1]);
          return domainPaddingScaleOf(
            resolvePositionMapping(effective, values, [0, 1], {
              registry: scaleRegistry,
              channels: context.channels,
              role,
            }),
            operation.name,
            positionPolicy,
          );
        }),
      );
    }
  }

  const buildPositionScale = (
    operation: IRPlotScaleOperation,
    values: Array<unknown>,
    range: readonly [number, number],
  ): PositionScale => {
    const role = roleByScale.get(operation);
    const padding = markDomainPaddingOf(operation);
    if (padding === undefined)
      return resolvePositionScale(operation, values, range, {
        registry: scaleRegistry,
        channels: context.channels,
        role,
      });

    const existing = role === undefined ? undefined : paddedScales.get(role);
    if (existing !== undefined) return existing;

    const mapping = role === undefined ? undefined : mappingsByRole.get(role);
    if (role === undefined || mapping === undefined || markPadding === undefined)
      throw new RetikzPlotError(`scale "${operation.name}" has no padding role`);

    const roleIndex = roles.indexOf(role);
    const localViews = paddingMarkDataViews ?? markDataViews;
    const paddingContext = markPadding;
    const automatic = automaticPadding.get(role);
    const group = markPadding.groupOf(operation.name, role, markDataViewsForRole(role));

    const samples = () => {
      const paddingFrame = requirePaddingFrame();
      const constraints = [];
      const clearance = {
        lower: (typeof padding.clearance === 'object' ? padding.clearance.lower : padding.clearance) ?? 0,
        upper: (typeof padding.clearance === 'object' ? padding.clearance.upper : padding.clearance) ?? 0,
      };

      const participants =
        automatic === undefined
          ? padding.marks.map(id => ({ id, participant: undefined }))
          : automatic.points.map(participant => ({ id: participant.view.mark.id, participant }));
      for (const { id, participant } of participants) {
        const view =
          participant === undefined
            ? localViews.find(candidate => candidate.mark.id === id)
            : localViews.find(candidate => candidate.markIndex === participant.view.markIndex);
        if (view === undefined) {
          // 共享域可引用其它消费视图的图元；由该图元所在视图提交其实际 range 约束
          if (participant !== undefined || markDataViewsForRole(role).some(candidate => candidate.mark.id === id))
            continue;

          throw new RetikzPlotError(
            `scale "${operation.name}" references unknown padding mark "${id}" or a mark that does not consume this scale`,
          );
        }

        const placed = paddingContext.placedTargetsOf(view, paddingFrame);
        const placedByKey = new Map(placed?.targets.map(target => [target.key, target]));
        const targetClearance = participant?.clearance ?? clearance;

        for (const target of paddingContext.targetsOf(view, roles)) {
          const positions = roles.map(
            (targetRole, index) => mappingsByRole.get(targetRole)?.normalize(target.values[index]) ?? NaN,
          );
          if (positions.some(position => !Number.isFinite(position) || position < 0 || position > 1)) continue;

          const mapped = paddingFrame.mapRoles?.(target.values);
          const placedTarget = target.key === undefined ? undefined : placedByKey.get(target.key);
          if (placed !== undefined && placedTarget === undefined)
            throw new RetikzPlotError(`mark "${id}" padding target must identify its placement target`);

          const effectiveMapped = placedTarget?.mappedRoles ?? mapped;
          if (coordinateDefinition.domainPadding?.measure !== undefined && effectiveMapped == null)
            throw new RetikzPlotError(
              `coordinate "${coordinateOperation.type}" requires mapped roles for domainPadding measurement`,
            );

          if (
            placedTarget !== undefined &&
            placedTarget.position !== null &&
            effectiveMapped !== undefined &&
            effectiveMapped !== null
          ) {
            const expected = paddingFrame.projectMappedRoles?.(effectiveMapped);
            if (
              expected !== undefined &&
              expected !== null &&
              (Math.abs(expected[0] - placedTarget.position[0]) > 1e-9 ||
                Math.abs(expected[1] - placedTarget.position[1]) > 1e-9)
            )
              throw new RetikzPlotError(`mark "${id}" screen placement cannot be measured in role space`);
          }

          const measured =
            effectiveMapped != null && coordinateDefinition.domainPadding?.measure !== undefined
              ? coordinateDefinition.domainPadding.measure({
                  frame: paddingFrame,
                  role,
                  mappedRoles: effectiveMapped,
                  extent: target.extent[roleIndex],
                  clearance: targetClearance,
                })
              : {
                  lower: target.extent[roleIndex] + targetClearance.lower,
                  upper: target.extent[roleIndex] + targetClearance.upper,
                };
          if (measured === null) continue;
          if (
            !Number.isFinite(measured.lower) ||
            !Number.isFinite(measured.upper) ||
            measured.lower < 0 ||
            measured.upper < 0
          )
            throw new RetikzPlotError(
              `coordinate "${coordinateOperation.type}" returned invalid domainPadding extents`,
            );

          const currentRange = paddingFrame.roleScales?.[role]?.range();
          const position =
            placedTarget?.mappedRoles != null && currentRange !== undefined
              ? paddingContext.positionOf(group, placedTarget.mappedRoles[roleIndex], mapping, currentRange)
              : positions[roleIndex];
          constraints.push({
            value: target.values[roleIndex],
            position,
            ...(placedTarget?.mappedRoles == null ? {} : { actual: placedTarget.mappedRoles[roleIndex] }),
            lower: measured.lower - clearance.lower,
            upper: measured.upper - clearance.upper,
          });
        }
      }

      return constraints;
    };

    const scale = markPadding.scaleOf(
      group,
      domainPaddingScope ?? 'root',
      padding,
      samples,
      mapping,
      'range' in operation && Array.isArray(operation.range) ? (operation.range as [number, number]) : range,
      automatic?.minimum,
      automatic?.points.map(({ view }) => view.mark),
    );
    paddedScales.set(role, scale);

    return scale;
  };

  // legend 预留：按 position 在对应边让出带宽，plotArea 据此收窄（决策 ⑩）
  const resolution = coordinateDefinition.resolve(parsedCoordinateOperation as never, {
    width,
    height,
    fontSize,
    ...(labelGap !== undefined ? { labelGap } : {}),
    ...(margin !== undefined ? { margin } : {}),
    ...(layoutReserve !== undefined ? { layoutReserve } : {}),
    legendReserve: legendReserve ?? {},
    textMeasurer,
    ...(plotAreaOverride !== undefined ? { plotAreaOverride } : {}),
    ...(roleRangeOverrides !== undefined ? { roleRangeOverrides } : {}),
    ...(guideRoleRangeOverrides !== undefined ? { guideRoleRangeOverrides } : {}),
    ...(provenance !== undefined ? { provenance } : {}),
    collectRoleValues: (role, opts) => collectValues(role, undefined, opts?.includeBaseline ?? false),
    collectPositionValues: (role, opts) => collectValues(role, opts?.axis, opts?.includeBaseline ?? false),
    collectAxisTicks,
    resolveGuideTicks,
    resolveVisibleGuideTicks,
    resolveScaleForRole: resolveScaleForDefinitionRole,
    resolvePositionScaleContinuity: operation =>
      resolvePositionScaleContinuity(operation, {
        registry: scaleRegistry,
        channels: context.channels,
        role: roleByScale.get(operation),
      }),
    buildPositionScale,
    assertBaselineScaleCompatible: (scaleType, marks, role) =>
      assertBaselineScaleCompatible(scaleType, marks, { registry: scaleRegistry, channels: context.channels, role }),
    axisGuides,
    lowerGuide,
    lowerCustomAxis,
    rows,
    marks: node.marks,
  });

  paddingFrameRef.current = resolution.frame;
  if (resolution.frame.type !== coordinateOperation.type) {
    throw new RetikzPlotError(
      `plot: coordinate definition "${coordinateOperation.type}" returned frame type "${resolution.frame.type}"; frame type must match the registered coordinate type`,
    );
  }

  if (
    resolution.frame.roles.length !== roles.length ||
    resolution.frame.roles.some((role, index) => role !== roles[index])
  ) {
    throw new RetikzPlotError(
      `plot: coordinate definition "${coordinateOperation.type}" returned frame roles [${resolution.frame.roles.join(', ')}]; frame roles must match definition roles [${roles.join(', ')}]`,
    );
  }

  return {
    frame: resolution.frame,
    gridLayers: resolution.gridLayers,
    axisLayers: resolution.axisLayers,
    plotArea: resolution.plotArea,
  };
};
