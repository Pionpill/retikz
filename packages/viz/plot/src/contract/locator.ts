import type { JsonObject } from '@retikz/foundation';

/**
 * 逻辑地址解析结果
 * @description position 与 lowering 摆放一致；meta 与 per-datum meta 同构；id 仅在 datumIdField 命中并已绑定具名 id 时回填
 */
export type PlotAnchorResolution = {
  /** 该 datum / series 的锚点屏幕位置（user units） */
  position: [number, number];
  /** 来源 meta */
  meta: JsonObject;
  /** 若给该元素绑定了具名 id，则回填；否则省略 */
  id?: string;
};

/** facet 定位过滤条件 */
export type PlotFacetLocatorOptions = {
  /** 分面的标识 */
  id: string;
  /** 分面行的标识键 */
  row?: string | number | boolean | null | Array<string | number | boolean | null>;
  /** 分面列的标识键 */
  column?: string | number | boolean | null | Array<string | number | boolean | null>;
};

/** datum / series 定位过滤条件 */
export type PlotLocatorOptions = {
  /** mark 序号；省略时取首个 mark */
  markIndex?: number;
  /** 坐标视图的标识 */
  coordinateView?: string;
  /** facet 过滤条件 */
  facet?: PlotFacetLocatorOptions;
  /** 轨道的标识 */
  track?: string;
};

/** Plot 定位器，将逻辑数据地址解析为场景锚点 */
export type PlotLocator = {
  /** 按变换后行索引解析数据项锚点 */
  datum: (transformedIndex: number, opts?: PlotLocatorOptions) => PlotAnchorResolution | null;
  /** 按系列值解析对应系列的区域锚点 */
  series: (value: string | number, opts?: PlotLocatorOptions) => PlotAnchorResolution | null;
  /** 按点路径字符串解析锚点 */
  resolve: (address: string) => PlotAnchorResolution | null;
};
