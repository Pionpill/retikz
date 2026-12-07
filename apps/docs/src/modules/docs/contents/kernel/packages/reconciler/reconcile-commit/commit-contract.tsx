import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { commitContractI18n } from './commit-contract.i18n';

/** 提交目标、诊断与错误契约 Block 图的语言 */
export type CommitContractProps = { lang?: Lang };

/** 用 TypeBlock 展示 ReconcilerCommitTarget、ReconcilerPreparedCommit、ReconcilerDiagnostic 与 RetikzReconcilerErrorCode */
const CommitContract: FC<CommitContractProps> = props => {
  const { lang = 'zh' } = props;
  const t = commitContractI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <TypeBlock
            id="cc-target"
            size={{ x: { kind: 'fixed', value: 256 } }}
            name="ReconcilerCommitTarget"
            description={t.targetDesc}
            hiddenSectionTitles
            attributes={[
              { id: 'cc-f-prep', name: 'prepare', type: '(msg: SceneCommit) => Prepared' },
              { name: 'dispose?', type: '() => void' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="cc-prep"
            size={{ x: { kind: 'fixed', value: 254 } }}
            name="ReconcilerPreparedCommit"
            description={t.prepDesc}
            hiddenSectionTitles
            attributes={[
              { name: 'commit', type: '() => void' },
              { name: 'rollback', type: '() => void' },
              { name: 'dispose', type: '() => void' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="cc-diag"
                size={{ x: { kind: 'fixed', value: 274 } }}
                name="ReconcilerDiagnostic"
                description={t.diagDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'code / phase', type: 'string / warn|trace|release|dispose' },
                  { name: 'severity', type: "'warning' | 'error'" },
                  { name: 'message / cause?', type: 'string / unknown' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="cc-err"
                size={{ x: { kind: 'fixed', value: 274 } }}
                name="RetikzReconcilerErrorCode"
                description={t.errDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'Contract', type: "'RECONCILER_CONTRACT_ERROR'" },
                  { name: 'Compile', type: "'RECONCILER_COMPILE_ERROR'" },
                  { name: 'Json', type: "'RECONCILER_JSON_ERROR'" },
                  { name: 'Default', type: "'RECONCILER_ERROR'" },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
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
