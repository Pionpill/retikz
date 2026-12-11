import type { Lang } from '@/i18n';

export const surfaceLoweringI18n = {
  zh: {
    ir: ['Surface IR', 'padding · border · overflow'],
    probe: ['探测唯一 child', '扣除 padding 缩小探测范围'],
    replay: ['组装与回放', '背景 Path + 内容 Scope + 边框 Path'],
    clip: ['pathClipDefinition', 'overflow="clip" 时注入'],
    output: ['Core Scope', '发布 surface 空间句柄'],
  },
  en: {
    ir: ['Surface IR', 'padding · border · overflow'],
    probe: ['Probe sole child', 'shrink proposal by padding'],
    replay: ['Assemble & replay', 'background + content Scope + border'],
    clip: ['pathClipDefinition', 'used when overflow="clip"'],
    output: ['Core Scope', 'publishes surface spatial handle'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
