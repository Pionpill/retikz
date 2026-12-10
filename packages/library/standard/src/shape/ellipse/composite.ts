import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerEllipse } from './pipeline';
import { EllipseSchema } from './schema';
import type { IREllipse } from './schema';

/** Ellipse 的 Core composite 注册项 */
export const ellipseDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'ellipse',
  schema: EllipseSchema,
  compile: (source: IREllipse) => ({ children: [lowerEllipse(source)] }),
});

/** 创建保留几何意图的 Ellipse Source */
export const createEllipse = (input: ShapeProperties<IREllipse>): IREllipse => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'ellipse',
});

/** Ellipse 的按需依赖贡献 */
export const ellipseProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'ellipse' }),
  makeDefinition: () => ellipseDefinition,
});
