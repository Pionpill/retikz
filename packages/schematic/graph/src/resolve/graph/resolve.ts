import type { CssColorValue, IRChild, IRScope, CanonicalTheme } from '@retikz/core';
import { categoricalColorAt, DEFAULT_CANONICAL_THEME } from '@retikz/core';
import type { NonEmptyReadonlyArray } from '@retikz/foundation';
import { isBlockPart, mapBlockChildren } from '@retikz/standard/block';

import type { IRGraph, IRGraphEntity, IRGraphRelation, IRGroup } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import { projectEntityGraphLayers, resolveEntity } from '../entity';
import { projectRelationGraphLayers, resolveRelation } from '../relation';
import type { GraphAuthorLayer } from '../theme';
import { resolveGraphAuthorSurfaceDefaults, resolveGraphTheme } from '../theme';
import type { GraphResolveContext } from './types';

type GraphSurfaceSource = Pick<IRGroup, 'background' | 'border' | 'cornerRadius'>;

type GraphContextSource = Pick<IRGraph | IRGroup, 'defaultGraph' | 'graphRules'>;

type GraphProjectionContext = Readonly<{
  layers: ReadonlyArray<GraphAuthorLayer>;
  blockTheme?: () => GraphSurfaceSource | undefined;
}>;

type GroupColorContext = {
  palette: NonEmptyReadonlyArray<CssColorValue>;
  colorByGroup: Map<string, CssColorValue>;
  nextGroupIndex: number;
};

const isGraphComposite = (child: IRChild, type: string): boolean =>
  'namespace' in child && child.namespace === GRAPH_NAMESPACE && child.type === type;

const isEntity = (child: IRChild): child is IRGraphEntity => isGraphComposite(child, GraphType.Entity);

const isRelation = (child: IRChild): child is IRGraphRelation => isGraphComposite(child, GraphType.Relation);

const isGraph = (child: IRChild): child is IRGraph => isGraphComposite(child, GraphType.Graph);

const isGroup = (child: IRChild): child is IRGroup => isGraphComposite(child, GraphType.Group);

const isScope = (child: IRChild): child is IRScope => !('namespace' in child) && child.type === 'scope';

const graphContext = (source: GraphContextSource, inherited: GraphProjectionContext): GraphProjectionContext => {
  if (source.defaultGraph === undefined && source.graphRules === undefined) return inherited;

  const layer: GraphAuthorLayer = {
    ...(source.defaultGraph === undefined ? {} : { defaults: source.defaultGraph }),
    ...(source.graphRules === undefined ? {} : { rules: source.graphRules }),
  };

  return { ...inherited, layers: [...inherited.layers, layer] };
};

const incomingSurfaceDefaults = (
  source: GraphSurfaceSource,
  context: GraphProjectionContext,
  target: 'group' | 'block',
): Partial<GraphSurfaceSource> => {
  const inherited = resolveGraphAuthorSurfaceDefaults(context.layers, target);
  const defaults = target === 'block' ? { ...context.blockTheme?.(), ...inherited } : inherited;
  return {
    ...(source.background === undefined && defaults?.background !== undefined
      ? { background: defaults.background }
      : {}),
    ...(source.border === undefined && defaults?.border !== undefined ? { border: defaults.border } : {}),
    ...(source.cornerRadius === undefined && defaults?.cornerRadius !== undefined
      ? { cornerRadius: defaults.cornerRadius }
      : {}),
  };
};

const projectEntity = (
  source: IRGraphEntity,
  context: GraphProjectionContext,
  options: GraphResolveContext,
): IRGraphEntity => projectEntityGraphLayers(resolveEntity(source, options), { ...options, layers: context.layers });

const projectRelation = (
  source: IRGraphRelation,
  context: GraphProjectionContext,
  options: GraphResolveContext,
): IRGraphRelation =>
  projectRelationGraphLayers(resolveRelation(source, options), { ...options, layers: context.layers });

const projectGraph = (source: IRGraph, context: GraphProjectionContext, options: GraphResolveContext): IRGraph => {
  const nestedContext = graphContext(source, { layers: context.layers });
  return {
    ...source,
    ...(source.children === undefined ? {} : { children: projectChildren(source.children, nestedContext, options) }),
  };
};

const projectGroup = (source: IRGroup, context: GraphProjectionContext, options: GraphResolveContext): IRGroup => {
  const nestedContext = graphContext(source, { layers: context.layers });
  return {
    ...source,
    ...incomingSurfaceDefaults(source, context, 'group'),
    ...(source.children === undefined ? {} : { children: projectChildren(source.children, nestedContext, options) }),
  };
};

const projectChildren = (
  children: ReadonlyArray<IRChild>,
  context: GraphProjectionContext,
  options: GraphResolveContext,
): Array<IRChild> => {
  const visit = (child: IRChild): IRChild => {
    if (isEntity(child)) return projectEntity(child, context, options);
    if (isRelation(child)) return projectRelation(child, context, options);
    if (isBlockPart(child)) {
      const part = mapBlockChildren(child, visit);
      return {
        ...part,
        namespace: 'standard',
        ...(child.type === 'block' ? incomingSurfaceDefaults(child, context, 'block') : {}),
      };
    }
    if (isGraph(child)) return projectGraph(child, context, options);
    if (isGroup(child)) return projectGroup(child, context, options);
    if (isScope(child)) return { ...child, children: child.children.map(visit) };

    return child;
  };
  return children.map(visit);
};

/** 创建当前 Graph 根范围内用于为分组分配分类色的上下文 */
const createGroupColorContext = (theme: CanonicalTheme): GroupColorContext => ({
  palette: theme.colors.categorical,
  colorByGroup: new Map(),
  nextGroupIndex: 0,
});

/** 按首次出现顺序从主题分类色板中为指定分组分配稳定颜色 */
const resolveGroupColor = (group: string, context: GroupColorContext): CssColorValue => {
  const existingColor = context.colorByGroup.get(group);
  if (existingColor !== undefined) return existingColor;

  const paletteIndex = context.nextGroupIndex % context.palette.length;
  const color = categoricalColorAt(context.palette, paletteIndex);
  context.colorByGroup.set(group, color);
  context.nextGroupIndex += 1;

  return color;
};

/** 为未显式指定颜色的实体注入其所属分组的分类色 */
const projectEntityGroupColor = (source: IRGraphEntity, context: GroupColorContext): IRGraphEntity => {
  if (source.group === undefined) return source;

  const color = resolveGroupColor(source.group, context);
  if (source.style?.color !== undefined) return source;

  return {
    ...source,
    style: { ...source.style, color },
  };
};

/** 为未显式指定颜色或描边色的关系注入其所属分组的分类色，并同步未覆写的端标颜色 */
const projectRelationGroupColor = (source: IRGraphRelation, context: GroupColorContext): IRGraphRelation => {
  if (source.group === undefined) return source;

  const color = resolveGroupColor(source.group, context);
  if (source.style?.color !== undefined || source.style?.stroke !== undefined) return source;

  return {
    ...source,
    style: { ...source.style, color },
    ...(source.sourceMarker?.color === undefined ? { sourceMarker: { ...source.sourceMarker, color } } : {}),
    ...(source.targetMarker?.color === undefined ? { targetMarker: { ...source.targetMarker, color } } : {}),
  };
};

/** 遍历可见子节点树，为声明了 `group` 的实体与关系分配并写入分组颜色 */
const projectGroupColors = (children: ReadonlyArray<IRChild>, context: GroupColorContext): Array<IRChild> => {
  const visit = (child: IRChild): IRChild => {
    if (isEntity(child)) return projectEntityGroupColor(child, context);
    if (isRelation(child)) return projectRelationGroupColor(child, context);
    if (isBlockPart(child)) {
      return { ...mapBlockChildren(child, visit), namespace: 'standard' };
    }
    if (isGraph(child) || isGroup(child) || isScope(child)) {
      return {
        ...child,
        ...(child.children === undefined ? {} : { children: child.children.map(visit) }),
      };
    }

    return child;
  };
  return children.map(visit);
};

/**
 * 将 Graph 根节点的局部默认配置、规则与分组分类色递归投影到可见后代节点
 *
 * @param source 待解析的 Graph 根 IR
 * @param options 已解析的 Graph 扩展定义注册表
 * @param theme 当前生效的 Core Theme，默认使用 `DEFAULT_CANONICAL_THEME`
 * @returns 投影完成并保持原始声明顺序的子节点列表
 */
export const resolveGraph = (
  source: IRGraph,
  options: GraphResolveContext,
  theme: CanonicalTheme = DEFAULT_CANONICAL_THEME,
): Array<IRChild> => {
  let shell: GraphSurfaceSource | undefined;
  const blockTheme = () => (shell ??= resolveGraphTheme(theme, options.graphThemeDefinitions).defaults.block ?? {});
  const projected = projectChildren(source.children ?? [], graphContext(source, { layers: [], blockTheme }), options);
  return projectGroupColors(projected, createGroupColorContext(theme));
};

/**
 * 将单个 Group 节点的局部默认配置与规则投影到其可见后代节点
 *
 * @param source 待解析的 Group IR
 * @param options 已解析的 Graph 扩展定义注册表
 * @param blockTheme 当前主题解析得到的 Block 外框默认外观
 * @returns 投影完成并保持原始声明顺序的子节点列表
 */
export const resolveGroupChildren = (
  source: IRGroup,
  options: GraphResolveContext,
  blockTheme?: GraphSurfaceSource,
): Array<IRChild> =>
  projectChildren(source.children ?? [], graphContext(source, { layers: [], blockTheme: () => blockTheme }), options);
