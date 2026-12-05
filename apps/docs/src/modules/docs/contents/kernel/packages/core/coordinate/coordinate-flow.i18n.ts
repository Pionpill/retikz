import type { Lang } from '@/i18n';

export const coordinateFlowI18n = {
  zh: {
    ir: ['IRCoordinate', '五种位置声明'],
    resolve: ['resolveCoordinate', '补齐默认原点与距离'],
    canon: ['CanonicalCoordinate', '静态位置配置'],
    compile: ['compileCoordinate', 'evaluatePosition 求值'],
    compiled: ['CompiledCoordinate', '局部点 localPoint'],
    ctx: ['PositionEvaluateContext', '引用查询与双空间投影'],
    target: ['evaluatePositionTarget', 'Path / between 复用'],
  },
  en: {
    ir: ['IRCoordinate', 'Five position forms'],
    resolve: ['resolveCoordinate', 'Fill default origin & distance'],
    canon: ['CanonicalCoordinate', 'Normalized position'],
    compile: ['compileCoordinate', 'evaluatePosition'],
    compiled: ['CompiledCoordinate', 'Local point'],
    ctx: ['PositionEvaluateContext', 'Lookup & space projection'],
    target: ['evaluatePositionTarget', 'Reused by Path / between'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
