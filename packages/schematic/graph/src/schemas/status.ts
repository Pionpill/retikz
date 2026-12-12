import { enum as zodEnum } from 'zod';

import { GraphStatus } from '../shared';

/** 校验 Entity 与 Relation 共享的语义状态 */
export const GraphStatusSchema = zodEnum(GraphStatus).describe('Closed Graph semantic status.');
