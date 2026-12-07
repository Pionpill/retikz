import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, FunctionBlock, LogicBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { weaveTransactionBlockI18n } from './weave-transaction-block.i18n';

/** WeaveTransaction 契约 Block 图的语言 */
export type WeaveTransactionBlockProps = { lang?: Lang };

/** 展示 WeaveTransaction 类契约、copyAttribute 按需浅拷贝与三段生命周期流转 */
const WeaveTransactionBlock: FC<WeaveTransactionBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = weaveTransactionBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="center">
        <FlexLayoutItem>
          <FunctionBlock
            id="wt-copy"
            size={{ x: { kind: 'fixed', value: 250 } }}
            name="copyAttribute"
            description={t.copyDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ body: 'column' }}
            params={[{ name: 'source', type: 'WeaveAttribute' }]}
            returns="WeaveAttribute"
            body={[
              { label: 'WeaveLookup', value: 'source.fork()' },
              { label: 'Map / Set', value: 'new Map(s) / new Set(s)' },
              { label: 'Array', value: '[...source]' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <ClassBlock
            id="wt-class"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="WeaveTransaction"
            description={t.txDesc}
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'readonly root', visibility: 'private', type: 'WeaveRoot' },
              { name: 'readonly previous', visibility: 'private', type: 'Map<WeaveStateOwner, State | null>' },
              { name: 'readonly ownedCollections', visibility: 'private', type: 'WeakSet<WeaveAttribute>' },
              { id: 'wt-phase', name: 'phase', visibility: 'private', type: "'preparing' | 'committed' | 'closed'" },
            ]}
            methods={[
              { name: 'readState', params: ['owner'], returns: 'Readonly<WeaveState>' },
              { name: 'editState', params: ['owner'], returns: 'WeaveState' },
              { id: 'wt-edit-attr', name: 'editStateAttribute', params: ['owner', 'key'], returns: 'EditableAttr' },
              { name: 'discardEntry', params: ['entry'], returns: 'void' },
              { name: 'commit / finish', returns: 'void' },
              { name: 'rollback', returns: 'void' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <LogicBlock
            id="wt-lifecycle"
            size={{ x: { kind: 'fixed', value: 270 } }}
            name={t.lifecycleTitle}
            description={t.lifecycleDesc}
            sectionFieldDirections={{ body: 'column' }}
            body={[
              { label: 'commit()', value: t.commitDesc },
              { label: 'finish()', value: t.finishDesc },
              { label: 'rollback()', value: t.rollbackDesc },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'wt-edit-attr', anchor: 'in' }, '-|-', { id: 'wt-copy', anchor: 'right' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'wt-phase', anchor: 'out' }, '-|-', { id: 'wt-lifecycle', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default WeaveTransactionBlock;
