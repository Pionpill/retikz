import type { Lang } from '@/i18n';

export const coordinateFlowI18n = {
  zh: {
    ir: ['IRCoordinate', '五种位置表达式'],
    resolve: ['resolveCoordinate', '补原点与 nodeDistance'],
    canon: ['CanonicalCoordinate', '保留命名引用'],
    evalPos: ['compileCoordinate', '调用 evaluatePosition 求双空间点'],
    compiled: ['CompiledCoordinate', '局部点 localPoint'],
    target: ['evaluatePositionTarget', '附加 reference 与连接面（Path 复用）'],
    ctx: ['PositionEvaluateContext', 'lookupReference · toLocal · toWorld'],
  },
  en: {
    ir: ['IRCoordinate', 'Five position forms'],
    resolve: ['resolveCoordinate', 'Fill origin & nodeDistance'],
    canon: ['CanonicalCoordinate', 'Keeps named references'],
    evalPos: ['compileCoordinate', 'Calls evaluatePosition (local / world)'],
    compiled: ['CompiledCoordinate', 'Local point localPoint'],
    target: ['evaluatePositionTarget', 'Adds reference & boundary (Path)'],
    ctx: ['PositionEvaluateContext', 'lookupReference · toLocal · toWorld'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
