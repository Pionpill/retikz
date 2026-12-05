import type { Lang } from '@/i18n';

/** 元素编译产物双层分桶图的多语言文本 */
export const artifactLayersI18n: Record<
  Lang,
  {
    rootTitle: string;
    layoutTitle: string;
    emitTitle: string;
    shapeVal: string;
    layoutVal: string;
    emitVal: string;
    contentVal: string;
    frameLayoutVal: string;
    placementVal: string;
    labelsLayoutVal: string;
    layoutOverallVal: string;
    partsEmitVal: string;
    labelsEmitVal: string;
    emitOverallVal: string;
  }
> = {
  zh: {
    rootTitle: 'CompiledNode（与 Prepared 同构）',
    layoutTitle: 'layout · 外观无关（查询与缓存复用）',
    emitTitle: 'emit · 外观相关（round + 资源登记）',
    shapeVal: 'CanonicalNodeShape / Boundary',
    layoutVal: 'PreparedNodeLayout & { overall }',
    emitVal: 'PreparedNodeEmit & { overall }',
    contentVal: '正文纯排版与公式降级',
    frameLayoutVal: '外框尺寸约束与形状中心偏移',
    placementVal: '定位后的 rect 与内容中心',
    labelsLayoutVal: 'measurement + placement',
    layoutOverallVal: 'CompiledNodeLayout（命中短路）',
    partsEmitVal: '外框与正文局部 ScenePrimitive[]',
    labelsEmitVal: '逐标签局部绘制切片',
    emitOverallVal: 'NodeEmitOutput { primitives, bounds }',
  },
  en: {
    rootTitle: 'CompiledNode (isomorphic to Prepared)',
    layoutTitle: 'layout · appearance-free (query & cache)',
    emitTitle: 'emit · appearance-bound (round + paint)',
    shapeVal: 'CanonicalNodeShape / Boundary',
    layoutVal: 'PreparedNodeLayout & { overall }',
    emitVal: 'PreparedNodeEmit & { overall }',
    contentVal: 'Pure text & TeX metrics',
    frameLayoutVal: 'Frame size constraints & shape offset',
    placementVal: 'Placed rect & content center',
    labelsLayoutVal: 'measurement + placement',
    layoutOverallVal: 'CompiledNodeLayout (short-circuit)',
    partsEmitVal: 'Local frame/content ScenePrimitive[]',
    labelsEmitVal: 'Per-label emitted slices',
    emitOverallVal: 'NodeEmitOutput { primitives, bounds }',
  },
};
