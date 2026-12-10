import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerRectangle } from './pipeline';
import { RectangleSchema } from './schema';
import type { IRRectangle } from './schema';

/** Rectangle 的 Core composite 注册项 */
export const rectangleDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'rectangle',
  schema: RectangleSchema,
  compile: (source: IRRectangle) => ({ children: [lowerRectangle(source)] }),
});

/** 创建保留几何意图的 Rectangle Source */
export const createRectangle = (input: ShapeProperties<IRRectangle>): IRRectangle => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'rectangle',
});

/** Rectangle 的按需依赖贡献 */
export const rectangleProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'rectangle' }),
  makeDefinition: () => rectangleDefinition,
});
