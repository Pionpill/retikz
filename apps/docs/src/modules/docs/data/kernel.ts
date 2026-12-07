import type { DocPageMetadataOverride, Page, Section } from './types';
import { DocDifficulty } from './types';

/** 标记以 Definition / registry 为主线的扩展指南。 */
const extensionGuide = (capability: string): DocPageMetadataOverride => ({
  pageType: 'extension',
  audience: 'extension-author',
  capability,
  sourceOfTruth: 'runtime',
});

/** Core 原文目录，同时提供组件进阶区的链接入口标题与顺序 */
const corePage: Page = {
  id: 'core',
  label: 'kernel.pkgCore',
  sidebarGroup: 'kernel.pkgGroupCore',
  children: [
    {
      id: 'contracts',
      label: 'kernel.pkgCoreContracts',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'resolution',
      label: 'kernel.pkgCoreResolution',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'definitions',
      label: 'kernel.pkgCoreDefinitions',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'extension-author', sourceOfTruth: 'runtime' },
    },
    {
      id: 'providers',
      label: 'kernel.pkgCoreProviders',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'extension-author', sourceOfTruth: 'runtime' },
    },
    {
      id: 'compilation',
      label: 'kernel.pkgCoreCompilation',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'compilation-environment',
      label: 'kernel.pkgCoreCompilationEnvironment',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'compilation-output',
      label: 'kernel.pkgCoreCompilationOutput',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'coordinate',
      label: 'kernel.pkgCoreCoordinates',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'node',
      label: 'kernel.pkgCoreNodeCompilation',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'path',
      label: 'kernel.pkgCorePathCompilation',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'scope',
      label: 'kernel.pkgCoreScopeCompilation',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
    {
      id: 'composite',
      label: 'kernel.pkgCoreCompositeCompilation',
      difficulty: DocDifficulty.Internals,
      meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
    },
  ],
};

export const kernelSection: Array<Section> = [
  {
    id: 'components',
    label: 'kernel.components',
    navigationDescription: 'kernel.componentsNavigationDescription',
    pages: [
      {
        id: 'introduction',
        label: 'kernel.introduction',
        difficulty: DocDifficulty.Beginner,
        meta: { pageType: 'entry', audience: 'user' },
      },
      {
        id: 'get-start',
        label: 'kernel.getStart',
        difficulty: DocDifficulty.Beginner,
        meta: { pageType: 'entry', audience: 'user' },
      },
      {
        id: 'changelog',
        label: 'kernel.changelog',
        children: [
          {
            id: 'v0-5',
            label: 'kernel.changelogV05',
            meta: { pageType: 'release', audience: 'user', sourceOfTruth: 'changelog' },
          },
          {
            id: 'v0-4',
            label: 'kernel.changelogV04',
            meta: { pageType: 'release', audience: 'user', sourceOfTruth: 'changelog' },
          },
          {
            id: 'v0-3',
            label: 'kernel.changelogV03',
            meta: { pageType: 'release', audience: 'user', sourceOfTruth: 'changelog' },
          },
          {
            id: 'v0-2',
            label: 'kernel.changelogV02',
            meta: { pageType: 'release', audience: 'user', sourceOfTruth: 'changelog' },
          },
          {
            id: 'v0-1',
            label: 'kernel.changelogV01',
            meta: { pageType: 'release', audience: 'user', sourceOfTruth: 'changelog' },
          },
        ],
        meta: {
          pageType: 'release',
          audience: 'user',
          capability: 'kernel.release',
          sourceOfTruth: 'changelog',
        },
      },
      {
        id: 'basic',
        label: 'kernel.basicConcepts',
        sidebarGroup: 'kernel.concepts',
        children: [
          {
            id: 'coordinate-system',
            label: 'kernel.coordinateSystem',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'position',
            label: 'kernel.positioning',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'core',
        label: 'kernel.coreConcepts',
        sidebarGroup: 'kernel.concepts',
        children: [
          {
            id: 'primitive-model',
            label: 'kernel.primitiveModel',
            difficulty: DocDifficulty.Advanced,
            meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'primitive-relations',
            label: 'kernel.primitiveRelations',
            difficulty: DocDifficulty.Advanced,
            meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'design',
        label: 'kernel.design',
        sidebarGroup: 'kernel.concepts',
        children: [
          {
            id: 'layers',
            label: 'kernel.layers',
            difficulty: DocDifficulty.Advanced,
            meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'sugar',
            label: 'kernel.sugar',
            difficulty: DocDifficulty.Advanced,
            meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'composite',
            label: 'kernel.refComposite',
            difficulty: DocDifficulty.Advanced,
            meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'theme',
            label: 'kernel.theme',
            difficulty: DocDifficulty.Advanced,
            meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'principles',
            label: 'kernel.principles',
            difficulty: DocDifficulty.Advanced,
            meta: {
              pageType: 'architecture',
              audience: 'maintainer',
              capability: 'kernel.architecture',
              sourceOfTruth: 'architecture',
            },
          },
        ],
      },
      {
        id: 'layout',
        label: 'kernel.layout',
        sidebarGroup: 'kernel.components',
        children: [
          {
            id: 'usage',
            label: 'kernel.layoutUsage',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'extend',
            label: 'kernel.layoutExtendedUsage',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          { id: 'mechanism', label: 'kernel.layoutMechanism', difficulty: DocDifficulty.Internals },
          {
            id: 'reference',
            label: 'kernel.layoutApiReference',
            meta: { pageType: 'reference', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'scope',
        label: 'kernel.scope',
        sidebarGroup: 'kernel.components',
        children: [
          {
            id: 'usage',
            label: 'kernel.scopeUsage',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'custom',
            label: 'kernel.scopeCustom',
            difficulty: DocDifficulty.Advanced,
            meta: extensionGuide('kernel.clip'),
          },
          { id: 'mechanism', label: 'kernel.scopeMechanism', difficulty: DocDifficulty.Internals },
          {
            id: 'reference',
            label: 'kernel.scopeApiReference',
            meta: { pageType: 'reference', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'node',
        label: 'kernel.node',
        sidebarGroup: 'kernel.components',
        children: [
          {
            id: 'usage',
            label: 'kernel.nodeUsage',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'extend',
            label: 'kernel.nodePositioning',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'labels',
            label: 'kernel.nodeLabels',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'shape',
            label: 'kernel.nodeShape',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'text',
            label: 'kernel.nodeText',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'coordinate',
            label: 'kernel.nodeCoordinate',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'custom-shape',
            label: 'kernel.nodeCustomShape',
            difficulty: DocDifficulty.Advanced,
            meta: extensionGuide('kernel.shape'),
          },
          {
            id: 'custom',
            label: 'kernel.nodeCustom',
            difficulty: DocDifficulty.Advanced,
            meta: extensionGuide('kernel.boundary'),
          },
          { id: 'mechanism', label: 'kernel.nodeMechanism', difficulty: DocDifficulty.Internals },
          {
            id: 'reference',
            label: 'kernel.nodeApiReference',
            meta: { pageType: 'reference', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'path',
        label: 'kernel.path',
        sidebarGroup: 'kernel.components',
        children: [
          {
            id: 'usage',
            label: 'kernel.pathUsage',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'draw',
            label: 'kernel.draw',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'step',
            label: 'kernel.step',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'arrow',
            label: 'kernel.arrow',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'mark',
            label: 'kernel.pathMark',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'label',
            label: 'kernel.pathLabel',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user' },
          },
          {
            id: 'custom-path',
            label: 'kernel.pathCustomPath',
            difficulty: DocDifficulty.Advanced,
            meta: extensionGuide('kernel.path-definition'),
          },
          {
            id: 'custom-arrow',
            label: 'kernel.pathCustomArrow',
            difficulty: DocDifficulty.Advanced,
            meta: extensionGuide('kernel.arrow'),
          },
          {
            id: 'custom-mark',
            label: 'kernel.pathCustomMark',
            difficulty: DocDifficulty.Advanced,
            meta: extensionGuide('kernel.mark'),
          },
          { id: 'mechanism', label: 'kernel.pathMechanism', difficulty: DocDifficulty.Internals },
          {
            id: 'reference',
            label: 'kernel.pathApiReference',
            meta: { pageType: 'reference', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'compilation-mechanisms',
        label: 'kernel.compilationMechanisms',
        sidebarGroup: 'kernel.internals',
        linkTo: '/kernel/packages/core',
        children: corePage.children.map(page => ({
          id: page.id,
          label: page.label,
          difficulty: page.difficulty,
          linkTo: `/kernel/packages/core/${page.id}`,
        })),
      },
      {
        id: 'runtime-mechanics',
        label: 'kernel.runtimeMechanics',
        sidebarGroup: 'kernel.internals',
        children: [
          {
            id: 'rendering-pipeline',
            label: 'kernel.renderingPipeline',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
          {
            id: 'incremental-updates',
            label: 'kernel.incrementalUpdates',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
          {
            id: 'text-metrics',
            label: 'kernel.textMetrics',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
          {
            id: 'component-composition',
            label: 'kernel.componentComposition',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
        ],
      },
    ],
  },
  {
    id: 'visual',
    label: 'kernel.visual',
    navigationDescription: 'kernel.visualNavigationDescription',
    pages: [
      {
        id: 'style',
        label: 'kernel.visualStyle',
        sidebarGroup: 'kernel.visual',
        meta: { pageType: 'group', audience: 'user' },
        children: [
          {
            id: 'pattern',
            label: 'kernel.effectsPattern',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'shadow',
            label: 'kernel.effectsShadow',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'blend',
            label: 'kernel.effectsBlend',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'custom-pattern',
            label: 'kernel.visualCustomPattern',
            difficulty: DocDifficulty.Advanced,
            meta: extensionGuide('kernel.pattern'),
          },
          {
            id: 'custom-shadow',
            label: 'kernel.visualCustomShadow',
            difficulty: DocDifficulty.Advanced,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'mechanism',
            label: 'kernel.visualMechanism',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'guide', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reference',
            label: 'kernel.visualApiReference',
            meta: { pageType: 'reference', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'animation',
        label: 'kernel.effectsAnimation',
        sidebarGroup: 'kernel.visual',
        meta: { pageType: 'group', audience: 'user' },
        children: [
          {
            id: 'usage',
            label: 'kernel.visualUsage',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'integration',
            label: 'kernel.visualIntegration',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'extended-usage',
            label: 'kernel.visualExtendedUsage',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'mechanism',
            label: 'kernel.visualMechanism',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'guide', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reference',
            label: 'kernel.visualApiReference',
            meta: { pageType: 'reference', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
        ],
      },
    ],
  },
  {
    id: 'packages',
    label: 'kernel.packages',
    navigationDescription: 'kernel.packagesNavigationDescription',
    navigationOrder: 1,
    pages: [
      {
        id: 'foundation',
        label: 'kernel.pkgFoundation',
        sidebarGroup: 'kernel.pkgGroupBase',
        children: [
          {
            id: 'utilities',
            meta: { pageType: 'guide', audience: 'user' },
            label: 'kernel.pkgFoundationUtilities',
            difficulty: DocDifficulty.Beginner,
          },
          {
            id: 'types-schemas',
            meta: { pageType: 'guide', audience: 'user' },
            label: 'kernel.pkgFoundationTypesSchemas',
            difficulty: DocDifficulty.Beginner,
          },
          {
            id: 'validation-errors',
            meta: { pageType: 'guide', audience: 'user' },
            label: 'kernel.pkgFoundationValidationErrors',
            difficulty: DocDifficulty.Beginner,
          },
          {
            id: 'reference',
            label: 'kernel.pkgFoundationApiReference',
            meta: {
              pageType: 'reference',
              audience: 'integrator',
              capability: 'kernel.foundation.api',
              sourceOfTruth: 'runtime',
            },
          },
        ],
      },
      {
        id: 'math',
        label: 'kernel.pkgMath',
        sidebarGroup: 'kernel.pkgGroupBase',
        children: [
          {
            id: 'primitives',
            meta: { pageType: 'guide', audience: 'user' },
            label: 'kernel.pkgMathPrimitives',
            difficulty: DocDifficulty.Internals,
          },
          {
            id: 'transforms',
            meta: { pageType: 'guide', audience: 'user' },
            label: 'kernel.pkgMathTransforms',
            difficulty: DocDifficulty.Internals,
          },
          {
            id: 'algorithms',
            meta: { pageType: 'guide', audience: 'user' },
            label: 'kernel.pkgMathAlgorithms',
            difficulty: DocDifficulty.Internals,
          },
          {
            id: 'reference',
            label: 'kernel.pkgMathApiReference',
            meta: {
              pageType: 'reference',
              audience: 'integrator',
              capability: 'kernel.math.api',
              sourceOfTruth: 'runtime',
            },
          },
        ],
      },
      corePage,
      {
        id: 'reconciler',
        label: 'kernel.pkgReconciler',
        sidebarGroup: 'kernel.pkgGroupCore',
        children: [
          {
            id: 'execute-scheduling',
            label: 'kernel.pkgReconcilerExecuteScheduling',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'execute-runtime',
            label: 'kernel.pkgReconcilerExecuteRuntime',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'execute-traversal',
            label: 'kernel.pkgReconcilerExecuteTraversal',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'execute-composite',
            label: 'kernel.pkgReconcilerExecuteComposite',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'execute-artifacts',
            label: 'kernel.pkgReconcilerExecuteArtifacts',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'weave-state',
            label: 'kernel.pkgReconcilerWeaveState',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'weave-scheduling',
            label: 'kernel.pkgReconcilerWeaveScheduling',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'weave-element-reuse',
            label: 'kernel.pkgReconcilerWeaveElementReuse',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'weave-composite-reuse',
            label: 'kernel.pkgReconcilerWeaveCompositeReuse',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'weave-diff',
            label: 'kernel.pkgReconcilerWeaveDiff',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reconcile-session',
            label: 'kernel.pkgReconcilerSession',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reconcile-commit',
            label: 'kernel.pkgReconcilerCommit',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'tex',
        label: 'kernel.pkgTex',
        sidebarGroup: 'kernel.pkgGroupExtension',
        children: [
          {
            id: 'authoring',
            meta: { pageType: 'guide', audience: 'user' },
            label: 'kernel.pkgTexAuthoring',
            difficulty: DocDifficulty.Beginner,
          },
          {
            id: 'configuration',
            meta: { pageType: 'guide', audience: 'user' },
            label: 'kernel.pkgTexConfiguration',
            difficulty: DocDifficulty.Beginner,
          },
          {
            id: 'mechanism',
            label: 'kernel.pkgTexMechanism',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'guide', audience: 'maintainer', capability: 'kernel.tex' },
          },
          {
            id: 'reference',
            label: 'kernel.pkgTexApiReference',
            meta: {
              pageType: 'reference',
              audience: 'integrator',
              capability: 'kernel.tex.api',
              sourceOfTruth: 'runtime',
            },
          },
        ],
      },
      {
        id: 'vanilla',
        label: 'kernel.pkgVanilla',
        sidebarGroup: 'kernel.pkgGroupFramework',
        children: [
          {
            id: 'authoring',
            label: 'kernel.pkgVanillaAuthoring',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'dom',
            label: 'kernel.pkgVanillaDom',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'runtime',
            label: 'kernel.pkgVanillaRuntime',
            difficulty: DocDifficulty.Advanced,
            meta: { pageType: 'guide', audience: 'integrator', sourceOfTruth: 'runtime' },
          },
          {
            id: 'mechanism',
            label: 'kernel.pkgVanillaMechanism',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'react',
        label: 'kernel.pkgReact',
        sidebarGroup: 'kernel.pkgGroupFramework',
        children: [
          {
            id: 'authoring',
            label: 'kernel.pkgReactAuthoring',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'host',
            label: 'kernel.pkgReactHost',
            difficulty: DocDifficulty.Beginner,
            meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
          },
          {
            id: 'mechanism',
            label: 'kernel.pkgReactMechanism',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'render',
        label: 'kernel.pkgRender',
        sidebarGroup: 'kernel.pkgGroupRender',
        children: [
          { id: 'overview', label: 'kernel.pkgOverview', difficulty: DocDifficulty.Internals },
          { id: 'svg', label: 'kernel.pkgRenderSvg', difficulty: DocDifficulty.Internals },
          { id: 'canvas', label: 'kernel.pkgRenderCanvas', difficulty: DocDifficulty.Internals },
          { id: 'hydration', label: 'kernel.pkgHydration', difficulty: DocDifficulty.Internals },
        ],
      },
    ],
  },
  {
    id: 'galleries',
    label: 'kernel.gallery',
    navigationDescription: 'kernel.galleryNavigationDescription',
    pages: [
      { id: 'karl-circle', label: 'kernel.galleryKarlCircle', difficulty: DocDifficulty.Beginner },
      { id: 'learning-path', label: 'kernel.galleryLearningPath', difficulty: DocDifficulty.Advanced },
      { id: 'ohms-law-circuit', label: 'kernel.galleryOhmsLawCircuit', difficulty: DocDifficulty.Advanced },
    ],
  },
];
