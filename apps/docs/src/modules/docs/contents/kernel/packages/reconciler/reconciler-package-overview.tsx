import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { reconcilerPackageOverviewI18n } from './reconciler-package-overview.i18n';

/** Reconciler 包结构总览图的语言参数 */
export type ReconcilerPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/reconciler 上游依赖、三层模块与代表子模块 */
const ReconcilerPackageOverview: FC<ReconcilerPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = reconcilerPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="start">
        <FlexLayoutItem>
          <PackageBlock
            id="pkg-core"
            size={{ x: { kind: 'fixed', value: 240 } }}
            name="@retikz/core"
            description={t.coreDesc}
            exports={[
              { id: 'core-ir', name: 'Scene', value: t.coreIr },
              { id: 'core-comp', name: 'Provider', value: t.coreComposite },
              { id: 'core-stage', name: 'Stages', value: t.coreStage },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-reconciler"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="@retikz/reconciler"
            note="v0.5.0-beta.1"
            description={t.recDesc}
            sectionOrder={['modules', 'exports', 'dependencies']}
            sectionTitles={{
              modules: t.modulesTitle,
              exports: t.exportsTitle,
              dependencies: t.depsTitle,
            }}
            modules={[
              { id: 'rec-exec', name: 'execute', value: t.modExecute },
              { id: 'rec-weave', name: 'weave', value: t.modWeave },
              { id: 'rec-reconcile', name: 'reconcile', value: t.modReconcile },
            ]}
            exports={[
              {
                name: 'Session & Patch',
                value: 'SceneReconciler, ReconcilerMode, WeaveBatch, SceneCommit, ...',
                direction: 'column',
              },
            ]}
            dependencies={['@retikz/core', '@retikz/foundation', '@retikz/math']}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-weave"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="weave"
                description={t.weaveDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Edits', value: 'WeaveBatch, WeaveElementPatchKind' },
                  { name: 'Patches', value: 'SceneOutputPatch, SceneRootPatch' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-reconcile"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="reconcile"
                description={t.reconcileDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Controller', value: 'SceneReconciler, ReconcilerResult' },
                  { name: 'Target', value: 'ReconcilerCommitTarget, ReconcilerDiagnostic' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'core-ir', anchor: 'out' }, '-|-', { id: 'rec-exec', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'core-stage', anchor: 'out' }, '-|-', { id: 'rec-weave', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'core-comp', anchor: 'out' }, '-|-', { id: 'rec-exec', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'rec-weave', anchor: 'out' }, '-|-', { id: 'mod-weave', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'rec-reconcile', anchor: 'out' }, '-|-', { id: 'mod-reconcile', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default ReconcilerPackageOverview;
