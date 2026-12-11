import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerPolygon } from './pipeline';
import { PolygonSchema } from './schema';
import type { IRPolygon } from './schema';

/** Polygon 的 Core composite 注册项 */
export const polygonDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'polygon',
  schema: PolygonSchema,
  compile: (source: IRPolygon) => ({ children: [lowerPolygon(source)] }),
});

/** 创建保留几何意图的 Polygon Source */
export const createPolygon = (input: ShapeProperties<IRPolygon>): IRPolygon => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'polygon',
});

/** Polygon 的按需依赖贡献 */
export const polygonProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'polygon' }),
  makeDefinition: () => polygonDefinition,
});
