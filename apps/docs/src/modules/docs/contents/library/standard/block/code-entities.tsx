import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Layout } from '@retikz/react';
import { ClassBlock, FunctionBlock, TypeBlock } from '@retikz/standard-react/block';

import type { Lang } from '@/i18n';

import { descriptions } from './code-entities.i18n';

export default function CodeEntities({ lang = 'zh' }: { lang?: Lang }) {
  const text = descriptions[lang];
  return (
    <Layout>
      <FlexLayout direction="column" gap={12}>
        <FlexLayoutItem>
          <TypeBlock
            size={{ x: { kind: 'fixed', value: 200 } }}
            name="UserIndex"
            description={text.index}
            templates={['T extends User']}
            note="extends Base"
            attributes={[{ name: 'size', type: 'number' }]}
            methods={[{ name: 'get', params: [{ name: 'id', type: 'UserId' }], returns: 'T | undefined' }]}
          />
        </FlexLayoutItem>
        <FlexLayoutItem>
          <TypeBlock name="UserId" definition="string" size={{ x: { kind: 'fixed', value: 200 } }} />
        </FlexLayoutItem>
      </FlexLayout>
      <ClassBlock
        position={[224, 0]}
        size={{ x: { kind: 'fixed', value: 224 } }}
        name="UserStore"
        description={text.store}
        templates={['T extends User']}
        attributes={[{ name: 'index', type: 'UserIndex<T>', visibility: 'private' }]}
        staticAttributes={[{ name: 'capacity', type: 'number', value: 100 }]}
        staticMethods={[{ name: 'empty', returns: 'UserStore<User>' }]}
        constructor={[{ params: [{ name: 'users', type: 'T[]' }] }]}
        methods={[
          { name: 'reindex', params: [{ name: 'users', type: 'T[]' }], returns: 'void', visibility: 'protected' },
          { name: 'find', params: [{ name: 'id', type: 'string' }], returns: 'T | undefined', visibility: 'public' },
        ]}
      />
      <FunctionBlock
        position={[472, 0]}
        size={{ x: { kind: 'fixed', value: 224 } }}
        name="findUser"
        description={text.lookup}
        templates={['T extends User']}
        params={[
          { name: 'store', type: 'UserStore<T>' },
          { name: 'id', type: 'string' },
        ]}
        returns={{
          fields: [
            { name: 'id', type: 'string' },
            { name: 'user', type: 'T | undefined' },
          ],
        }}
        body="return { id, user: store.find(id) }"
      />
    </Layout>
  );
}
