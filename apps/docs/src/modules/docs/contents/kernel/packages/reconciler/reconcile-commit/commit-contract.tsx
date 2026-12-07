import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { commitContractI18n } from './commit-contract.i18n';

/** 提交目标与诊断契约 Block 图的语言 */
export type CommitContractProps = { lang?: Lang };

/** 用 TypeBlock 展示 ReconcilerCommitTarget、ReconcilerPreparedCommit 与 ReconcilerDiagnostic */
const CommitContract: FC<CommitContractProps> = props => {
  const { lang = 'zh' } = props;
  const t = commitContractI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <TypeBlock
            id="cc-target"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name="ReconcilerCommitTarget"
            description={t.targetDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ methods: 'column' }}
            methods={[
              { id: 'cc-f-prep', name: 'prepare', params: ['msg: SceneCommit'], returns: 'Prepared' },
              { name: 'dispose?', returns: 'void' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="cc-prep"
            size={{ x: { kind: 'fixed', value: 250 } }}
            name="ReconcilerPreparedCommit"
            description={t.prepDesc}
            hiddenSectionTitles
            methods={[
              { name: 'commit', returns: 'void' },
              { name: 'rollback', returns: 'void' },
              { name: 'dispose', returns: 'void' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="cc-diag"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name="ReconcilerDiagnostic"
            description={t.diagDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'code', type: 'string' },
              { name: 'phase', type: "'warn' | 'trace' | 'release' | 'dispose'" },
              { name: 'severity', type: "'warning' | 'error'" },
              { name: 'message', type: 'string' },
              { name: 'cause?', type: 'unknown' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'cc-f-prep', anchor: 'out' }, '-|-', { id: 'cc-prep', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cc-prep', anchor: 'right' }, '-|-', { id: 'cc-diag', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
    </Layout>
  );
};

export default CommitContract;
