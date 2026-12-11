import type { IRPathArrow } from '@retikz/core';
import type { IRArrowStyle, IRPathBase, IRPathStyle } from '@retikz/core';

import type { CanonicalRelation, MergedRelationAppearance, MergedRelationStructure } from '../../resolve';
import type { IRGraphRelation, IRGraphRelationMarkerAppearance, IRGraphRelationMarkerRecipe } from '../../schemas';

const marker = (
  recipe: false | IRGraphRelationMarkerRecipe,
  appearance: IRGraphRelationMarkerAppearance | undefined,
): IRArrowStyle | undefined => (recipe === false ? undefined : { ...recipe, ...appearance });

const RELATION_ONLY_FIELDS = new Set<keyof IRGraphRelation>([
  'namespace',
  'type',
  'source',
  'target',
  'role',
  'kind',
  'predicate',
  'status',
  'direction',
  'group',
  'labels',
  'route',
  'sourceMarker',
  'targetMarker',
  'labelTextForeground',
  'labelFont',
  'labelOpacity',
]);

const isDefinedPathField = ([key, value]: [string, unknown]): boolean =>
  !RELATION_ONLY_FIELDS.has(key as keyof IRGraphRelation) && value !== undefined;

/** 剔除关系专属语义字段，提取已显式声明的 Core Path 字段 */
const definedPathFields = (source: IRGraphRelation): Partial<IRPathBase> =>
  Object.fromEntries(Object.entries(source).filter(isDefinedPathField));

/** 从关系有效外观中提取 Core Path 样式片段 */
const pathAppearanceOf = (appearance: MergedRelationAppearance): IRPathStyle => appearance.style ?? {};

/**
 * 将规范关系及其解析后的结构与外观下沉为单个 Core Path
 *
 * @param relation 已解析的规范关系；省略 `source.route` 时默认生成从起点到终点的直线段
 * @param structure 合并后的端点标记与虚线结构
 * @param appearance 合并后的路径样式、端标外观与标签样式
 * @returns 对应的 Core Path IR
 */
export const lowerRelation = (
  relation: CanonicalRelation,
  structure: MergedRelationStructure,
  appearance: MergedRelationAppearance,
): IRPathBase => {
  const source = relation.source;
  const route =
    source.route ??
    ([
      { type: 'step', kind: 'move', to: source.source },
      { type: 'step', kind: 'line', to: source.target },
    ] as const);

  const sourceMarker = marker(structure.sourceMarker, appearance.sourceMarker);
  const targetMarker = marker(structure.targetMarker, appearance.targetMarker);
  const arrow: IRPathArrow = {
    ...(sourceMarker === undefined ? {} : { start: sourceMarker }),
    ...(targetMarker === undefined ? {} : { end: targetMarker }),
  };

  const labels = source.labels?.map(label => {
    const textColor = label.textColor ?? appearance.labelTextForeground;
    const opacity = label.opacity ?? appearance.labelOpacity;
    const family = label.font?.family ?? appearance.labelFont?.family;
    const size = label.font?.size ?? appearance.labelFont?.size;
    const weight = label.font?.weight ?? appearance.labelFont?.weight;
    const fontStyle = label.font?.style ?? appearance.labelFont?.style;
    const font =
      label.font === undefined && appearance.labelFont === undefined
        ? undefined
        : {
            ...(family === undefined ? {} : { family }),
            ...(size === undefined ? {} : { size }),
            ...(weight === undefined ? {} : { weight }),
            ...(fontStyle === undefined ? {} : { style: fontStyle }),
          };

    return {
      ...label,
      ...(label.side === undefined ? { side: 'center' as const } : {}),
      ...(textColor === undefined ? {} : { textColor }),
      ...(font === undefined ? {} : { font }),
      opacity,
    };
  });

  const dashPattern = source.style?.dashPattern ?? structure.dashPattern;

  return {
    type: 'path',
    ...definedPathFields(source),
    style: {
      ...pathAppearanceOf(appearance),
      ...Object.fromEntries(
        Object.entries(source.style ?? {}).filter(([, value]: [string, unknown]) => value !== undefined),
      ),
      ...(dashPattern === false ? {} : { dashPattern }),
    },
    children: route,
    arrow,
    ...(labels === undefined || labels.length === 0 ? {} : { label: labels.length === 1 ? labels[0] : labels }),
  };
};
