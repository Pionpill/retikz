import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerCircle } from './pipeline';
import { CircleSchema } from './schema';
import type { IRCircle } from './schema';

/** Circle 的 Core composite 注册项 */
export const circleDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'circle',
  schema: CircleSchema,
  compile: (source: IRCircle) => ({ children: [lowerCircle(source)] }),
});

/** 创建保留几何意图的 Circle Source */
export const createCircle = (input: ShapeProperties<IRCircle>): IRCircle => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'circle',
});

/** Circle 的按需依赖贡献 */
export const circleProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'circle' }),
  makeDefinition: () => circleDefinition,
});
