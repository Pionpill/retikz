import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { reconcilerApiI18n } from './reconciler-api.i18n';

/** SceneReconciler 会话 API 契约 Block 图的语言 */
export type ReconcilerApiProps = { lang?: Lang };

/** 用 TypeBlock 与 ClassBlock 展示 SceneReconcilerOptions、SceneReconciler 类与 ReconcilerResult 契约 */
const ReconcilerApi: FC<ReconcilerApiProps> = props => {
  const { lang = 'zh' } = props;
  const t = reconcilerApiI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <TypeBlock
            id="ra-opt"
            size={{ x: { kind: 'fixed', value: 260 } }}
            name="SceneReconcilerOptions"
            description={t.optDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'mode?', type: "'full' | 'incremental'" },
              { name: 'updateStrategy?', type: "'auto' | 'full' (incremental)" },
              { name: 'target?', type: 'ReconcilerCommitTarget' },
              { name: 'captureProvenance?', type: 'boolean' },
              { name: 'trace?', type: 'PerformanceTraceSink' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <ClassBlock
            id="ra-cls"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="SceneReconciler<T>"
            description={t.clsDesc}
            showVisibility
            attributes={[
              { visibility: 'private', name: 'status', type: 'ReconcilerStatus' },
              { visibility: 'private', name: 'current?', type: 'ReconcilerResult<T>' },
              { visibility: 'private', name: 'weave?', type: 'WeaveManager<T>' },
              { visibility: 'private', name: 'deferred?', type: 'DeferredPreparation' },
            ]}
            methods={[
              { id: 'ra-m-pub', name: 'mount', params: ['source'], returns: 'ReconcilerResult' },
              { name: 'replace', params: ['source', 'options?'], returns: 'ReconcilerResult' },
              { name: 'update', params: ['batch', 'expected?'], returns: 'ReconcilerResult' },
              { name: 'updateTarget / read', returns: 'ReconcilerResult' },
              { name: 'getScopeId', params: ['path?', 'expected?'], returns: 'string' },
              { name: 'diagnostics / dispose', returns: 'Diagnostic[] / void' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="ra-res"
            size={{ x: { kind: 'fixed', value: 250 } }}
            name="ReconcilerResult<T>"
            description={t.resDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'revision', type: 'number (starts at 0)' },
              { name: 'compilation', type: 'SceneCompilationSnapshot<T>' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'ra-opt', anchor: 'right' }, '-|-', { id: 'ra-cls', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'ra-m-pub', anchor: 'out' }, '-|-', { id: 'ra-res', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default ReconcilerApi;
