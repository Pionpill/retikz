import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { weaveEntryI18n } from './weave-entry.i18n';

/** WeaveEntry 与 WeaveTransaction 契约 Block 图的语言 */
export type WeaveEntryProps = { lang?: Lang };

/** 用 TypeBlock 与 ClassBlock 展示 WeaveEntry 双槽、WeaveNodeState 与 WeaveTransaction 事务契约 */
const WeaveEntryDiagram: FC<WeaveEntryProps> = props => {
  const { lang = 'zh' } = props;
  const t = weaveEntryI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <TypeBlock
            id="we-entry"
            size={{ x: { kind: 'fixed', value: 236 } }}
            name="WeaveEntry (Node)"
            description={t.entryDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'readonly type', type: "'node'" },
              { id: 'we-f-cur', name: 'current', type: 'WeaveNodeState | null' },
              { id: 'we-f-pen', name: 'pending', type: 'WeaveNodeState | null' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="we-state"
            size={{ x: { kind: 'fixed', value: 296 } }}
            name="WeaveNodeState"
            description={t.stateDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'parent', type: 'WeaveRoot | WeaveScopeEntry' },
              { name: 'origin', type: '{ own: IRNode, context }' },
              { name: 'resolve? / compile?', type: 'WeaveResolve / WeaveCompile' },
              { name: 'contribution?', type: 'WeaveContribution' },
              { name: 'referenceReads', type: 'WeaveReferenceRead[]' },
              { name: 'dependencies / consumers', type: 'ReadonlyMap / ReadonlySet' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <ClassBlock
            id="we-tx"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="WeaveTransaction"
            description={t.txDesc}
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'previous', type: 'Map<Entry | Root, State | null>' },
              { name: 'ownedCollections', type: 'WeakSet<WeaveAttribute>' },
              { name: 'phase', type: "'preparing' | 'committed' | 'closed'" },
            ]}
            methods={[
              { id: 'we-m-edit', name: 'editState / editStateAttribute', params: ['owner'], returns: 'pending' },
              { name: 'commit / finish', returns: 'void' },
              { name: 'rollback', returns: 'void' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'we-f-cur', anchor: 'out' }, '-|-', { id: 'we-state', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'we-f-pen', anchor: 'out' }, '-|-', { id: 'we-state', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'we-m-edit', anchor: 'in' }, '-|-', { id: 'we-state', anchor: 'right' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
    </Layout>
  );
};

export default WeaveEntryDiagram;
