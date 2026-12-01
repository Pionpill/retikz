import type { ExternalDatasets, IRDataReference } from '@retikz/data';

import type { PreparedTableData } from '../../contract';
import type { AnyTableStructureDefinition } from '../../contract';
import type { IRTableCellLayoutDefaults } from '../../schemas';

/** 表格结构解析选项 */
export type TableStructureResolveOptions = Readonly<{
  /** 根 Table 外部数据引用 */
  data?: IRDataReference;
  /** 在 Cell padding 物化前应用的已解析区域默认值 */
  defaultCellLayout?: IRTableCellLayoutDefaults | null;
  /** 宿主注入的外部 datasets */
  datasets?: ExternalDatasets;
  /** 本次准备的规范结果，不再次解析源数据 */
  preparedData?: PreparedTableData;
  /** 用户自定义 structure definitions */
  structureDefinitions?: ReadonlyArray<AnyTableStructureDefinition>;
}>;
