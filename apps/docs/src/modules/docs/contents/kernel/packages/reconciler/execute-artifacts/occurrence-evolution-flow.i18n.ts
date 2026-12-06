import type { Lang } from '@/i18n';

/** 三层 Occurrence 演进流程图的双语文本 */
export const occurrenceEvolutionFlowI18n = {
  zh: {
    locator: ['CompileOccurrenceLocator', 'sourcePath · expansionPath'],
    capture: ['captureScene', '前序扫终图 · 算 ownerPath'],
    trackerIn: ['追踪器三表', 'ownerMap · primitiveRecordMap'],
    compileOcc: ['CompileSceneOccurrence', 'ownerPath(含 null) · emission'],
    resolveTopo: ['resolveSceneTopology', 'null → revision · 拼 identity'],
    revIn: ['提交版本号', 'revision'],
    sceneOcc: ['SceneOccurrence', 'identity · semanticOwner · parent'],
  },
  en: {
    locator: ['CompileOccurrenceLocator', 'sourcePath · expansionPath'],
    capture: ['captureScene', 'Pre-order walk · ownerPath'],
    trackerIn: ['Tracker Maps', 'ownerMap · primitiveRecordMap'],
    compileOcc: ['CompileSceneOccurrence', 'ownerPath(null) · emission'],
    resolveTopo: ['resolveSceneTopology', 'null → revision · identity'],
    revIn: ['Commit Version', 'revision'],
    sceneOcc: ['SceneOccurrence', 'identity · semanticOwner · parent'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
