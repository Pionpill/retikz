import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerArc } from './pipeline';
import { ArcSchema } from './schema';
import type { IRArc } from './schema';

/** Arc 的 Core composite 注册项 */
export const arcDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'arc',
  schema: ArcSchema,
  compile: (source: IRArc) => ({ children: [lowerArc(source)] }),
});

/** 创建保留几何意图的 Arc Source */
export const createArc = (input: ShapeProperties<IRArc>): IRArc => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'arc',
});

/** Arc 的按需依赖贡献 */
export const arcProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'arc' }),
  makeDefinition: () => arcDefinition,
});
