import { defineComposite } from '@retikz/core';
import type { CoreDependencyProvider } from '@retikz/core';

import { STANDARD_NAMESPACE } from '../../_shared';
import type { ShapeProperties } from '../_shared';
import { lowerSector } from './pipeline';
import { SectorSchema } from './schema';
import type { IRSector } from './schema';

/** Sector 的 Core composite 注册项 */
export const sectorDefinition = defineComposite({
  namespace: STANDARD_NAMESPACE,
  type: 'sector',
  schema: SectorSchema,
  compile: (source: IRSector) => ({ children: [lowerSector(source)] }),
});

/** 创建保留几何意图的 Sector Source */
export const createSector = (input: ShapeProperties<IRSector>): IRSector => ({
  ...input,
  namespace: STANDARD_NAMESPACE,
  type: 'sector',
});

/** Sector 的按需依赖贡献 */
export const sectorProvider: CoreDependencyProvider = Object.freeze({
  key: Object.freeze({ capability: 'composite', namespace: STANDARD_NAMESPACE, type: 'sector' }),
  makeDefinition: () => sectorDefinition,
});
