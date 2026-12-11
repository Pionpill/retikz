import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Layout } from '@retikz/react';
import { ClassBlock, InstanceBlock } from '@retikz/standard-react/block';

export default function ClassInstanceEntry() {
  return (
    <Layout>
      <FlexLayout direction="row" gap={24} alignItems="start">
        <FlexLayoutItem>
          <ClassBlock
            size={{ x: { kind: 'fixed', value: 220 } }}
            name="Counter"
            attributes={[{ name: 'count', type: 'number', visibility: 'private' }]}
            methods={[{ name: 'inc', returns: 'number', visibility: 'public' }]}
          />
        </FlexLayoutItem>
        <FlexLayoutItem>
          <InstanceBlock
            size={{ x: { kind: 'fixed', value: 220 } }}
            name="hits"
            className="Counter"
            attributes={[{ name: 'count', value: 12 }]}
          />
        </FlexLayoutItem>
      </FlexLayout>
    </Layout>
  );
}
