import { BoundaryLabelSchema } from '../../schemas';

/** 边界标签的静态默认值，模块初始化时从权威 Schema 读取一次 */
export const DEFAULT_BOUNDARY_LABEL = BoundaryLabelSchema.parse({ text: '' });
