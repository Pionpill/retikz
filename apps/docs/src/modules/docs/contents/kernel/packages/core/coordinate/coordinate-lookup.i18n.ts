import type { Lang } from '@/i18n';

/** lookupReference 分级查询与失败转换流程图的多语言文本 */
export const coordinateLookupI18n: Record<
  Lang,
  {
    query: readonly [string, string];
    posPath: readonly [string, string];
    boundPath: readonly [string, string];
    missPath: readonly [string, string];
    view: readonly [string, string];
    fail: readonly [string, string];
    missEdge: string;
    resolvedEdge: string;
    placeholderEdge: string;
  }
> = {
  zh: {
    query: ['lookupReference(id, kind?)', '按当前命名空间查询可见引用'],
    posPath: ["kind = 'position'", '点与占位均放行，只读中心'],
    boundPath: ["kind = 'boundary' | anchor", '需要完整几何边界或锚点'],
    missPath: ['未注册 / 占位未就绪', '返回 undefined'],
    view: ['PositionReferenceView', '返回 geometry 与就绪态'],
    fail: ['null → 可恢复失败', 'LayoutProbeRecoverableError'],
    missEdge: '未命中',
    resolvedEdge: 'resolved',
    placeholderEdge: 'placeholder',
  },
  en: {
    query: ['lookupReference(id, kind?)', 'Query visible namespace'],
    posPath: ["kind = 'position'", 'Center-only; placeholder passes'],
    boundPath: ["kind = 'boundary' | anchor", 'Needs full boundary or anchor'],
    missPath: ['Unregistered / unready', 'Returns undefined'],
    view: ['PositionReferenceView', 'Returns geometry & state'],
    fail: ['null → recoverable error', 'LayoutProbeRecoverableError'],
    missEdge: 'miss',
    resolvedEdge: 'resolved',
    placeholderEdge: 'placeholder',
  },
};
