import type {
  CompiledPatternTile,
  PaintValue,
  PaintResource,
  CanonicalPatternLineStyle,
  PatternEmitContext,
  PatternEmitOutput,
  ScenePrimitive,
} from '../../contract';
import {
  resolveGraphicOpacity,
  createContractViolationError,
  createLayoutProbeRecoverableError,
  safeThrownDetail,
} from '../../resolve';
import type { InputPaintResolution, PaintResolution, PatternLineResolution } from '../../resolve';
import { materializeScenePrimitives } from '../_shared';
import { formatResourceId, serializeResourceContent, createSceneResourceStore } from './identity';
import { encodePathCommandSequence } from './path';

/** 路径图元复用命令专用序列化，其余字段保留完整 JSON 内容语义 */
const serializePatternPrimitive = (primitive: ScenePrimitive): string => {
  if (primitive.type !== 'path') return serializeResourceContent(primitive);
  const keys = Object.keys(primitive);
  // ⚡常用描边路径直接输出有序字段；任何其它字段都进入完整序列化，避免遗漏扩展内容
  if (
    (primitive.stroke === undefined || typeof primitive.stroke === 'string') &&
    keys.every(key => key === 'commands' || key === 'stroke' || key === 'strokeWidth' || key === 'type')
  ) {
    return `{"commands":[${encodePathCommandSequence(primitive.commands)}]${primitive.stroke === undefined ? '' : `,"stroke":${JSON.stringify(primitive.stroke)}`}${primitive.strokeWidth === undefined ? '' : `,"strokeWidth":${JSON.stringify(primitive.strokeWidth)}`},"type":"path"}`;
  }
  const fields: Array<string> = [];
  // ⚡路径通常包含大量坐标，命令走定制序列化，样式和扩展字段仍按原内容完整处理
  for (const key of keys.sort()) {
    const value: unknown = Reflect.get(primitive, key);
    if (value === undefined) continue;
    const content =
      key === 'commands'
        ? `[${encodePathCommandSequence(primitive.commands)}]`
        : value !== null && typeof value === 'object'
          ? serializeResourceContent(value)
          : JSON.stringify(value);
    fields.push(`${JSON.stringify(key)}:${content}`);
  }
  return `{${fields.join(',')}}`;
};

/** 图案外层字段固定，逐图元处理而不重复遍历完整声明 */
const serializePatternTile = (tile: CompiledPatternTile): string =>
  `{${tile.background === undefined ? '' : `"background":${JSON.stringify(tile.background)},`}"motif":[${tile.motif.map(serializePatternPrimitive).join(',')}]${tile.rotation === undefined ? '' : `,"rotation":${JSON.stringify(tile.rotation)}`},"size":${JSON.stringify(tile.size)}}`;

/** 登记已解析的绘制资源，普通颜色直接返回 */
export type RegisterPaint = (paint: InputPaintResolution | undefined) => PaintValue | undefined;

/** paint 资源注册表：仅负责 cache、去重和 Scene resource materialization */
export type PaintRegistry = {
  /** 透传颜色或登记绘制资源，返回场景可引用的绘制值 */
  register: RegisterPaint;
  /** 导入已生成的绘制资源，不再调用 Pattern provider */
  importResource: (resource: PaintResource) => Extract<PaintValue, { kind: 'resourceRef' }>;
  /** 按登记顺序读取资源；给定 id 集合时只返回匹配项 */
  getResources: (ids?: ReadonlySet<string>) => Array<PaintResource>;
};

/** compile 仅消费 resolve 阶段已绑定的 pattern 并调用 provider emit */
const emitPatternTile = (
  resolution: Extract<PaintResolution, { pattern: unknown }>,
  round: (n: number) => number,
  register: RegisterPaint,
): CompiledPatternTile => {
  const {
    spec,
    pattern: { definition, size, style, fill },
  } = resolution;
  const allowed = new Set<string>();
  const bind: RegisterPaint = paint => {
    const value = register(paint);
    if (typeof value === 'object' && value.kind === 'resourceRef') allowed.add(value.id);
    return value;
  };
  const bindLine = (line: PatternLineResolution): CanonicalPatternLineStyle => ({ ...line, stroke: bind(line.stroke) });
  const context: PatternEmitContext = {
    size,
    ...bindLine(style.base),
    fill: bind(fill),
    fillRule: spec.fillRule,
    ...resolveGraphicOpacity(spec.opacity),
    radius: spec.radius,
    round,
  };
  if (spec.background !== undefined) context.background = spec.background;
  if (style.horizontalStyle !== undefined) context.horizontalStyle = bindLine(style.horizontalStyle);
  if (style.verticalStyle !== undefined) context.verticalStyle = bindLine(style.verticalStyle);
  if (style.lineStyleCycle !== undefined)
    context.lineStyleCycle = { period: style.lineStyleCycle.period, styles: style.lineStyleCycle.styles.map(bindLine) };
  let emitted: PatternEmitOutput;

  try {
    emitted = definition.emit(context);
  } catch (e) {
    throw createLayoutProbeRecoverableError(`Pattern '${spec.shape}' emit failed: ${safeThrownDetail(e)}`, {
      cause: e,
      providerKey: `pattern:${spec.shape}`,
    });
  }

  let tileSize = size;
  if ('resources' in emitted) {
    throw createContractViolationError(`Pattern '${spec.shape}' output: provider cannot declare resources.`);
  }
  let emittedMotif: Iterable<ScenePrimitive>;
  // 同时检查两个字段，避免将携带单个同名元数据字段的 iterable 误判为完整 tile
  if ('tileSize' in emitted && 'motif' in emitted) {
    emittedMotif = emitted.motif;
    if (!Number.isFinite(emitted.tileSize) || emitted.tileSize <= 0) {
      throw createContractViolationError(
        `Pattern '${spec.shape}' emit returned an invalid tileSize (${String(emitted.tileSize)}); it must be a finite number greater than 0.`,
      );
    }

    tileSize = round(emitted.tileSize);
  } else {
    emittedMotif = emitted;
  }

  const motif = materializeScenePrimitives(`Pattern '${spec.shape}' motif`, emittedMotif, allowed);
  const tile: CompiledPatternTile = { size: tileSize, motif };
  if (spec.background !== undefined) tile.background = spec.background;
  if (spec.rotation !== undefined) tile.rotation = spec.rotation;

  return tile;
};

/** 创建 compile resource 注册表 */
export const createPaintRegistry = (round: (n: number) => number): PaintRegistry => {
  /** 当前编译内已发射的声明；导入内容不能代替本地 provider 的输出 */
  const resourceIdBySpecMap = new Map<string, string>();
  /** 按最终内容身份保存资源，保持首次登记顺序 */
  const resources = createSceneResourceStore<PaintResource>();

  const importResource: PaintRegistry['importResource'] = resource => {
    resources.store(resource);
    return { kind: 'resourceRef', id: resource.id };
  };

  // ⚡连续重复声明按稳定 spec 身份命中，独立等值对象仍比较规范内容键
  let previousSpec: PaintResolution['spec'] | undefined;
  let previousId: string;
  let previousMode: string | undefined;
  const register: RegisterPaint = paint => {
    if (paint === undefined || typeof paint === 'string') return paint;

    const resolution: PaintResolution = paint;
    const mode = 'pattern' in resolution ? resolution.pattern.mode : undefined;
    if (resolution.spec === previousSpec && mode === previousMode) return { kind: 'resourceRef', id: previousId };
    const specKey = serializeResourceContent(resolution.spec);
    const cacheKey = mode === undefined ? specKey : mode + specKey;
    const existingId = resourceIdBySpecMap.get(cacheKey);
    if (existingId !== undefined) {
      previousSpec = resolution.spec;
      previousMode = mode;
      previousId = existingId;
      return { kind: 'resourceRef', id: existingId };
    }

    const resource: PaintResource =
      'pattern' in resolution
        ? { kind: 'paint', id: '', spec: resolution.spec, tile: emitPatternTile(resolution, round, register) }
        : resolution.spec.kind === 'image'
          ? { kind: 'paint', id: '', spec: resolution.spec }
          : { kind: 'paint', id: '', spec: resolution.spec };
    const id = formatResourceId(
      'paint',
      // ⚡复用登记缓存键的规范声明，图元仍走完整内容序列化，不改变字段或摘要语义
      'tile' in resource ? `{"spec":${specKey},"tile":${serializePatternTile(resource.tile)}}` : `{"spec":${specKey}}`,
    );
    resource.id = id;
    const reference = importResource(resource);
    resourceIdBySpecMap.set(cacheKey, id);
    previousSpec = resolution.spec;
    previousMode = mode;
    previousId = id;
    return reference;
  };

  return { register, importResource, getResources: resources.getResources };
};
