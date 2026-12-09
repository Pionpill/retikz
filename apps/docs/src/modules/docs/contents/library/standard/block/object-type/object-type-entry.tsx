import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Layout } from '@retikz/react';
import { ObjectBlock, TypeBlock } from '@retikz/standard-react/block';

export default function ObjectTypeEntry() {
  return (
    <Layout>
      <FlexLayout direction="row" gap={24} alignItems="start">
        <FlexLayoutItem>
          <TypeBlock
            size={{ x: { kind: 'fixed', value: 210 } }}
            name="Point"
            attributes={[
              { name: 'x', type: 'number' },
              { name: 'y', type: 'number' },
            ]}
          />
        </FlexLayoutItem>
        <FlexLayoutItem>
          <ObjectBlock
            size={{ x: { kind: 'fixed', value: 210 } }}
            name="origin"
            attributes={[
              { name: 'x', value: 0 },
              { name: 'y', value: 0 },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>
    </Layout>
  );
}
