import type { infer as ZodInfer } from 'zod';

import type { DeepReadonly } from '../../shared';
import type {
  TableBorderLineSchema,
  TableBorderContributionSchema,
  TableBorderLocatorEntrySchema,
  TableBorderManifestAtomSchema,
  TableBorderManifestEntrySchema,
  TableBorderPathMetaSchema,
  TableBorderSourceSchema,
  TableCellManifestEntrySchema,
  TableLayoutManifestSchema,
  TableTrackManifestEntrySchema,
} from './schema';

/** 边框候选贡献的几何来源 */
export type TableBorderSource = DeepReadonly<ZodInfer<typeof TableBorderSourceSchema>>;

/** 边框下沉至 Core 路径时使用的完整线条样式 */
export type TableBorderLine = DeepReadonly<ZodInfer<typeof TableBorderLineSchema>>;

/** 单个原子边段的边框候选贡献 */
export type TableBorderContribution = DeepReadonly<ZodInfer<typeof TableBorderContributionSchema>>;

/** 布局清单中保留胜出项与全部候选的原子边段记录 */
export type TableBorderManifestAtom = DeepReadonly<ZodInfer<typeof TableBorderManifestAtomSchema>>;

/** 布局清单中合并后的可见边框线段记录 */
export type TableBorderManifestEntry = DeepReadonly<ZodInfer<typeof TableBorderManifestEntrySchema>>;

/** 输出到 Core Path 上的表格边框元数据 */
export type TableBorderPathMeta = DeepReadonly<ZodInfer<typeof TableBorderPathMetaSchema>>;

/** 边框定位器使用的合并边键与 Core Path 标识映射 */
export type TableBorderLocatorEntry = DeepReadonly<ZodInfer<typeof TableBorderLocatorEntrySchema>>;

/** 布局清单中的行或列轨道几何条目 */
export type TableTrackManifestEntry = DeepReadonly<ZodInfer<typeof TableTrackManifestEntrySchema>>;

/** 布局清单中的单元格几何、身份与溯源条目 */
export type TableCellManifestEntry = DeepReadonly<ZodInfer<typeof TableCellManifestEntrySchema>>;

/** 单次表格编译产出的只读布局清单 */
export type TableLayoutManifest = DeepReadonly<ZodInfer<typeof TableLayoutManifestSchema>>;
