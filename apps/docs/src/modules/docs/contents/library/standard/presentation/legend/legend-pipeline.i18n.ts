import type { Lang } from '@/i18n';

/** 图中步骤与辅助说明 */
export const legendPipelineI18n: Record<Lang, Array<readonly [string, string]>> = {
  zh: [
    ['Legend IR', 'items / ramp 契约'],
    ['legendDefinition', '校验与结构 probe'],
    ['求解 slot', 'title range / body exact'],
    ['replay', '回放已选 child 结果'],
    ['Core IR[]', '普通场景子图元'],
    ['LegendArtifact', '并列类型化 compile 产物'],
  ],
  en: [
    ['Legend IR', 'items / ramp contract'],
    ['legendDefinition', 'validate & structural probe'],
    ['Resolve slot', 'title range / body exact'],
    ['replay', 'replay selected child results'],
    ['Core IR[]', 'ordinary scene children'],
    ['LegendArtifact', 'parallel typed compile artifact'],
  ],
};
