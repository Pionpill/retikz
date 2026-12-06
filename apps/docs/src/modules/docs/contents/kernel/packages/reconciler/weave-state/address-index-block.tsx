import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { addressIndexBlockI18n } from './address-index-block.i18n';

/** WeaveAddressIndex 契约 Block 图的语言 */
export type AddressIndexBlockProps = { lang?: Lang };

/** 展示 WeaveAddressIndex、WeaveLookup 与 WeaveNameIndex 的类契约与协作关系 */
const AddressIndexBlock: FC<AddressIndexBlockProps> = props => {
  const { lang = 'zh' } = props;
  const t = addressIndexBlockI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <ClassBlock
            id="ai-lookup"
            size={{ x: { kind: 'fixed', value: 260 } }}
            name="WeaveLookup"
            templates={['TKey', 'TValue']}
            description={t.lookupDesc}
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[{ name: 'branch', visibility: 'private', type: 'LookupBranch<TKey, TValue> | undefined' }]}
            methods={[
              { name: 'fork', returns: 'WeaveLookup<TKey, TValue>' },
              { name: 'get / has', params: ['key'], returns: 'TValue | undefined / boolean' },
              { name: 'set / delete', params: ['key', 'value?'], returns: 'this / boolean' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <ClassBlock
            id="ai-index"
            size={{ x: { kind: 'fixed', value: 270 } }}
            name="WeaveAddressIndex"
            description={t.indexDesc}
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { id: 'ai-paths', name: 'readonly paths', type: 'WeaveLookup<WeaveEntry, PropertyPath>' },
              { id: 'ai-names', name: 'readonly names', type: 'WeaveNameIndex' },
            ]}
            constructor={[
              {
                params: ['root', 'tx', 'previous?', 'changed?', 'removed?', 'structure?', 'moved?'],
              },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <ClassBlock
            id="ai-name-index"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="WeaveNameIndex"
            description={t.nameDesc}
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'declarations', visibility: 'private', type: 'WeaveLookup<string, ReadonlySet<WeaveEntry>>' },
              { name: 'composites', visibility: 'private', type: 'WeaveLookup<CompositeEntry, true>' },
              { name: 'memberships', visibility: 'private', type: 'WeaveLookup<WeaveEntry, ReadonlyArray<string>>' },
            ]}
            methods={[
              { name: 'namespaceOf', params: ['entry', 'committed?'], returns: 'WeaveRoot | WeaveScopeEntry' },
              { name: 'lastDeclaration', params: ['namespace', 'name'], returns: 'WeaveEntry | undefined' },
              { name: 'shadowsOutput', params: ['owner', 'id'], returns: 'boolean' },
              {
                name: 'lookup',
                params: ['query', 'generatedBindings', 'committed?'],
                returns: 'WeaveNameBinding | undefined',
              },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'ai-paths', anchor: 'in' }, '-|-', { id: 'ai-lookup', anchor: 'right' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'ai-names', anchor: 'out' }, '-|-', { id: 'ai-name-index', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default AddressIndexBlock;
