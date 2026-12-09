import type { Lang } from '@/i18n';

/** 坐标点解析与登记流程图的双语文案 */
export type CoordinateResolutionFlowCopy = Readonly<{
  read: readonly [string, string];
  resolve: readonly [string, string];
  namespace: readonly [string, string];
  register: readonly [string, string];
  consume: readonly [string, string];
}>;

export const coordinateResolutionFlowI18n: Record<Lang, CoordinateResolutionFlowCopy> = {
  zh: {
    read: ['读取 position', '5 种点定位形态'],
    resolve: ['解析全局坐标', '求值并应用 Scope 变换'],
    namespace: ['NamespaceStack', '读取已登记引用'],
    register: ['登记零尺寸点', '0×0 记录（不输出图元）'],
    consume: ['供后续引用', '定位与路径端点查询'],
  },
  en: {
    read: ['Read position', '5 point-placement forms'],
    resolve: ['Resolve world coords', 'evaluate + Scope transform'],
    namespace: ['NamespaceStack', 'read registered entries'],
    register: ['Register zero-size', '0×0 record, no primitive'],
    consume: ['Ready for lookup', 'positions & path endpoints'],
  },
};
