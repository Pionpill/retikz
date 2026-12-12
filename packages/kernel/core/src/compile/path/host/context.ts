import type { PropertyPath } from '@retikz/foundation';

import type { ScenePrimitive, CompiledPathAppearance, PathDefinitionCompileContext } from '../../../contract';
import { visitSceneContent } from '../../../contract';
import type { StrokePathResolution } from '../../../resolve';
import { guardProviderOutput, resolvePath as resolvePathValue, resolveStrokePathProviders } from '../../../resolve';
import type { IRPathBase, IRStep } from '../../../schemas';
import { snapshotProviderOutputJson } from '../../_shared';
import type { RegisterPaint } from '../../resource';
import { createPathLabelCallbacks } from '../label';
import { compileStrokePath, lowerStrokePathGeometry, wrapPathPrimitiveOutput } from '../stroke';
import type { CompiledStrokePath, PreparedStrokePathCompilation } from '../stroke';
import { bindPathTargets, pathTargetViewOf } from '../target';
import type { BoundPathResolution, PathCompileContext, PathEmitOutput } from '../types';

/** 判断路径是否已经绑定标准描边的装饰定义 */
const hasStrokeBindings = (path: BoundPathResolution): path is BoundPathResolution & StrokePathResolution =>
  path.stroke !== undefined;

/** ⚡只复制宿主已生成的 JSON 描边数据，保留共享引用与 undefined，避免通用结构化克隆开销 */
const cloneStrokeOutput = (output: PathEmitOutput): PathEmitOutput => {
  const copies = new WeakMap<object, object>();
  /** 递归脱离可变容器，同次输出内的别名仍指向同一副本 */
  const cloneValue = (value: unknown): unknown => {
    if (value === null || typeof value !== 'object') return value;
    const cached = copies.get(value);
    if (cached !== undefined) return cached;
    if (Array.isArray(value)) {
      const copy = new Array<unknown>(value.length);
      copies.set(value, copy);
      for (let index = 0; index < value.length; index++) copy[index] = cloneValue(value[index]);
      return copy;
    }
    const copy: Record<string, unknown> = {};
    copies.set(value, copy);
    for (const key of Object.keys(value)) {
      const entry = cloneValue((value as Record<string, unknown>)[key]);
      if (key === '__proto__')
        Object.defineProperty(copy, key, { value: entry, enumerable: true, configurable: true, writable: true });
      else copy[key] = entry;
    }
    return copy;
  };
  return cloneValue(output) as PathEmitOutput;
};

/** 单次路径 Definition 调用的受控隔离状态与复用输入 */
export type PathDefinitionHostState = {
  /** 本次调用允许输出的已登记资源 ID 集合 */
  allowedResourceIds: Set<string>;
  /** 宿主构造的裁剪包装图元映射，供输出快照校验 */
  hostClips: WeakMap<object, ScenePrimitive>;
  /** 内置标准描边可直接复用已生成输出而不深克隆 */
  reuseStrokeOutput: boolean;
  /** 可复用的已准备描边编译产物 */
  prepared?: PreparedStrokePathCompilation;
};

/** 为一次路径 Definition 调用组装受控的宿主能力，不跨编译保存状态 */
export const createPathDefinitionContext = (
  resolution: BoundPathResolution,
  context: PathCompileContext,
  { allowedResourceIds, hostClips, reuseStrokeOutput, prepared }: PathDefinitionHostState,
) => {
  let compiledStroke: CompiledStrokePath | undefined;
  const {
    scopeChain,
    scopeDefaults,
    theme,
    targetResolver,
    onWarn,
    boundaryStore,
    resolveTransform,
    registerPaint: registerContextPaint,
    resources,
    lowerTex,
    rootFontSize,
    registries,
    round,
    measureText,
  } = context;
  const { irPath, definition, targets, canon: canonicalPath } = resolution;
  const targetWarn = (code: string, message: string, node?: { irPath?: PropertyPath }): void =>
    onWarn({ code, message, path: node?.irPath ?? irPath });
  const targetView = pathTargetViewOf(targets, targetWarn, boundaryStore, resolveTransform);

  const kind = definition.name;
  const registerPaint: RegisterPaint = paint => {
    const registered = registerContextPaint(paint);
    if (typeof registered === 'object' && registered.kind === 'resourceRef') allowedResourceIds.add(registered.id);
    return registered;
  };

  const emitOptions = {
    registerClipPath: context.registerClipPath,
    resources,
    onWarn,
    scopeChain,
    registerPaint,
    targetView,
    lowerTex,
  };
  const resolutionOf = (nextPath: IRPathBase): BoundPathResolution =>
    bindPathTargets(
      resolvePathValue(nextPath, {
        scopeDefaults,
        rootFontSize,
        gatingOn: lowerTex !== undefined,
        warn: targetWarn,
        mode: theme.mode,
        pathRegistry: registries.pathRegistry,
        arrowRegistry: registries.arrowRegistry,
        markRegistry: registries.markRegistry,
        patternRegistry: registries.patternRegistry,
        round,
        irPath,
      }),
      { scopeChain, targetResolver },
    );

  /** ⚡同次标准描边只准备一次 provider 和目标视图，派生路径仍独立解析 */
  const compileStroke = (nextPath?: IRPathBase): CompiledStrokePath => {
    const sourceResolution = nextPath === undefined ? resolution : resolutionOf(nextPath);
    const strokeResolution = hasStrokeBindings(sourceResolution)
      ? sourceResolution
      : resolveStrokePathProviders(sourceResolution, {
          rootFontSize,
          gatingOn: lowerTex !== undefined,
          warn: targetWarn,
          mode: theme.mode,
          pathRegistry: registries.pathRegistry,
          arrowRegistry: registries.arrowRegistry,
          markRegistry: registries.markRegistry,
          patternRegistry: registries.patternRegistry,
          round,
          irPath,
        });
    const emittedTargetView =
      sourceResolution === resolution
        ? targetView
        : pathTargetViewOf(strokeResolution.targets, targetWarn, boundaryStore, resolveTransform);
    return compileStrokePath(
      strokeResolution,
      { targetView: emittedTargetView, round, measureText, options: emitOptions },
      nextPath === undefined ? prepared : undefined,
    );
  };

  /** 只认证本次返回给 Definition 的宿主裁绘组，校验时比对其隔离快照。 */
  const recordHostClips = (primitives: ReadonlyArray<ScenePrimitive>) => {
    for (const primitive of primitives) {
      if (primitive.type !== 'group') continue;
      if (primitive.clipRef !== undefined)
        hostClips.set(primitive, snapshotProviderOutputJson('Path host', primitive, 'text clip'));
      recordHostClips(primitive.children);
    }
    return primitives;
  };

  const emitStroke = (nextPath?: IRPathBase) => {
    // ⚡缓存命中先于 provider 解析和视图构建
    const emitted = nextPath === undefined ? (compiledStroke ??= compileStroke()) : compileStroke(nextPath);
    const output = emitted.emit.overall;
    if (output === null) return null;
    // 只许可本次宿主实际取得的可信缓存内容；配套资源由调用方恢复
    const strokeResources = resources();
    visitSceneContent({ primitives: output.primitives, resources: strokeResources }, primitive => {
      if (primitive.type === 'group' || primitive.type === 'text') return;
      for (const field of ['fill', 'stroke'] as const) {
        const paint = primitive[field];
        if (typeof paint === 'object' && paint.kind === 'resourceRef') allowedResourceIds.add(paint.id);
      }
    });
    // ⚡内置描边只转交宿主结果；自定义 Definition 每次调用仍得到独立副本
    const result = reuseStrokeOutput ? output : cloneStrokeOutput(output);
    if (strokeResources.clips.length > 0) recordHostClips(result.primitives);
    return result;
  };

  const materializePath = (input?: { children?: ReadonlyArray<IRStep> }) => {
    const base =
      input?.children === undefined
        ? resolution
        : resolutionOf({
            type: 'path',
            kind: 'stroke',
            children: input.children.map(step => ('label' in step ? { ...step, label: undefined } : step)),
          });
    const emittedResolution = {
      ...base,
      canon: {
        ...base.canon,
        children: base.canon.children?.map(step => ('label' in step ? { ...step, label: undefined } : step)),
        label: undefined,
        marks: undefined,
        fill: undefined,
        stroke: undefined,
        strokeWidth: 1,
        rotate: undefined,
        scale: undefined,
      },
    };
    const geometry = lowerStrokePathGeometry(emittedResolution, {
      targetView: pathTargetViewOf(emittedResolution.targets, targetWarn, boundaryStore, resolveTransform),
      round,
      measureText,
      options: emitOptions,
    });

    return geometry?.commands ?? [];
  };

  let appearance: CompiledPathAppearance | undefined;
  /** 只有 Definition 实际读取外观时才登记对应 paint，描边缓存命中不触发重复登记 */
  const appearanceOf = (): CompiledPathAppearance => {
    if (appearance !== undefined) return appearance;
    const resolvedFill = canonicalPath.fill === undefined ? undefined : emitOptions.registerPaint(canonicalPath.fill);
    const resolvedStroke =
      canonicalPath.stroke === undefined ? undefined : emitOptions.registerPaint(canonicalPath.stroke);
    appearance = Object.freeze({
      strokeEnabled: canonicalPath.strokeEnabled,
      ...(canonicalPath.color === undefined ? {} : { color: canonicalPath.color }),
      ...(resolvedFill === undefined ? {} : { fill: resolvedFill }),
      ...(resolvedStroke === undefined ? {} : { stroke: resolvedStroke }),
      fillRule: canonicalPath.fillRule,
      strokeWidth: canonicalPath.strokeWidth,
      ...(canonicalPath.dashPattern.length === 0 ? {} : { dashPattern: canonicalPath.dashPattern }),
      dashOffset: canonicalPath.dashOffset,
      lineCap: canonicalPath.lineCap,
      lineJoin: canonicalPath.lineJoin,
      opacity: canonicalPath.opacity,
      fillOpacity: canonicalPath.fillOpacity,
      strokeOpacity: canonicalPath.strokeOpacity,
      ...(canonicalPath.shadow === undefined ? {} : { shadow: canonicalPath.shadow }),
      blendMode: canonicalPath.blendMode,
    });
    return appearance;
  };

  const { emitHostLabels, resolveHostLabel, emitBoundaryLabels, hostLabelBoundsPoints } = createPathLabelCallbacks(
    resolution,
    context,
    targetWarn,
  );

  const definitionContext: PathDefinitionCompileContext = {
    path: canonicalPath,
    materializePath,
    emitStroke,
    emitHostLabels: input => recordHostClips(emitHostLabels(input)),
    resolveHostLabel,
    emitBoundaryLabels: input => recordHostClips(emitBoundaryLabels(input)),
    wrapOutput: output =>
      guardProviderOutput(`Path '${kind}'`, () => {
        const boundsPoints = [...output.boundsPoints, ...hostLabelBoundsPoints];
        const primitives = [...output.primitives];
        const primitive = primitives.at(0);
        if (primitive === undefined) return { primitives, boundsPoints };

        return wrapPathPrimitiveOutput({
          path: canonicalPath,
          primitive,
          bodyPrims: primitives,
          boundsPoints,
          round,
        });
      }),
    get appearance() {
      return appearanceOf();
    },
    round,
  };
  return { definitionContext, getCompiledStroke: () => compiledStroke };
};
