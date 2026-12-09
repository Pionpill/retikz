import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';

import { kernelSection } from '@/modules/docs/data';
import { buildSidebarCategories } from '@/modules/docs/layout';

const identityT = ((key: string) => key) as TFunction;

describe('Kernel 包侧栏数据', () => {
  it('保留各包及其文档 URL 层级，不将更新日志混入开发包', () => {
    const packages = buildSidebarCategories(identityT, 'kernel', kernelSection).find(
      category => category.value === 'packages',
    );

    expect(
      packages?.modules.map(module => [
        module.value,
        module.label,
        module.children?.map(child => [child.value, child.label]),
      ]),
    ).toEqual([
      [
        'foundation',
        'kernel.pkgFoundation',
        [
          ['utilities', 'kernel.pkgFoundationUtilities'],
          ['types-schemas', 'kernel.pkgFoundationTypesSchemas'],
          ['validation-errors', 'kernel.pkgFoundationValidationErrors'],
          ['reference', 'common.apiReference'],
        ],
      ],
      [
        'math',
        'kernel.pkgMath',
        [
          ['primitives', 'kernel.pkgMathPrimitives'],
          ['transforms', 'kernel.pkgMathTransforms'],
          ['algorithms', 'kernel.pkgMathAlgorithms'],
          ['reference', 'common.apiReference'],
        ],
      ],
      [
        'core',
        'kernel.pkgCore',
        [
          ['contracts', 'kernel.pkgCoreContracts'],
          ['resolution', 'kernel.pkgCoreResolution'],
          ['definitions', 'kernel.pkgCoreDefinitions'],
          ['providers', 'kernel.pkgCoreProviders'],
          ['compilation', 'kernel.pkgCoreCompilation'],
          ['compilation-environment', 'kernel.pkgCoreCompilationEnvironment'],
          ['compilation-output', 'kernel.pkgCoreCompilationOutput'],
          ['coordinate', 'kernel.pkgCoreCoordinates'],
          ['node', 'kernel.pkgCoreNodeCompilation'],
          ['path', 'kernel.pkgCorePathCompilation'],
          ['scope', 'kernel.pkgCoreScopeCompilation'],
          ['composite', 'kernel.pkgCoreCompositeCompilation'],
        ],
      ],
      [
        'reconciler',
        'kernel.pkgReconciler',
        [
          ['execute-scheduling', 'kernel.pkgReconcilerExecuteScheduling'],
          ['execute-runtime', 'kernel.pkgReconcilerExecuteRuntime'],
          ['execute-traversal', 'kernel.pkgReconcilerExecuteTraversal'],
          ['execute-composite', 'kernel.pkgReconcilerExecuteComposite'],
          ['execute-artifacts', 'kernel.pkgReconcilerExecuteArtifacts'],
          ['weave-state', 'kernel.pkgReconcilerWeaveState'],
          ['weave-scheduling', 'kernel.pkgReconcilerWeaveScheduling'],
          ['weave-element-reuse', 'kernel.pkgReconcilerWeaveElementReuse'],
          ['weave-composite-reuse', 'kernel.pkgReconcilerWeaveCompositeReuse'],
          ['weave-diff', 'kernel.pkgReconcilerWeaveDiff'],
          ['reconcile-session', 'kernel.pkgReconcilerSession'],
          ['reconcile-commit', 'kernel.pkgReconcilerCommit'],
        ],
      ],
      [
        'tex',
        'kernel.pkgTex',
        [
          ['authoring', 'kernel.pkgTexAuthoring'],
          ['configuration', 'kernel.pkgTexConfiguration'],
          ['mechanism', 'common.implementation'],
          ['reference', 'common.apiReference'],
        ],
      ],
      [
        'vanilla',
        'kernel.pkgVanilla',
        [
          ['authoring', 'kernel.pkgVanillaAuthoring'],
          ['dom', 'kernel.pkgVanillaDom'],
          ['runtime', 'kernel.pkgVanillaRuntime'],
          ['mechanism', 'common.implementation'],
        ],
      ],
      [
        'react',
        'kernel.pkgReact',
        [
          ['authoring', 'kernel.pkgReactAuthoring'],
          ['host', 'kernel.pkgReactHost'],
          ['mechanism', 'common.implementation'],
        ],
      ],
      [
        'render',
        'kernel.pkgRender',
        [
          ['overview', 'kernel.pkgOverview'],
          ['svg', 'kernel.pkgRenderSvg'],
          ['canvas', 'kernel.pkgRenderCanvas'],
          ['hydration', 'kernel.pkgHydration'],
        ],
      ],
    ]);
  });
});
