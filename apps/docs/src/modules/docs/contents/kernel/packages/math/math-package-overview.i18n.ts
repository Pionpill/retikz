import type { Lang } from '@/i18n';

export const mathPackageOverviewI18n = {
  zh: {
    pkgDesc: '运行时零依赖的二维数值与计算几何底座',
    modulesTitle: 'Modules · 能力模块',
    exportsTitle: 'Exports · 根入口导出',
    modPrimitives: '点、向量、包围盒与弧',
    modTransforms: '局部/世界坐标与矩阵',
    modAlgorithms: '求交、弧长与圆角轮廓',
    modConstants: '容差与角度弧度换算',
    primDesc: '子模块：二维几何原语',
    algoDesc: '子模块：确定性计算几何算法',
  },
  en: {
    pkgDesc: 'Zero-dependency 2D numeric & geometry engine',
    modulesTitle: 'Modules',
    exportsTitle: 'Exports (root entry)',
    modPrimitives: 'Points, vectors & arcs',
    modTransforms: 'Spaces & affine matrices',
    modAlgorithms: 'Intersections & fillets',
    modConstants: 'Epsilon & angle units',
    primDesc: 'Sub-module: 2D geometry primitives',
    algoDesc: 'Sub-module: deterministic geometry algorithms',
  },
} as const satisfies Record<Lang, Record<string, string>>;
