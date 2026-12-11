import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Layout } from '@retikz/react';
import { FunctionBlock, LogicBlock } from '@retikz/standard-react/block';

export default function FunctionLogicEntry() {
  return (
    <Layout>
      <FlexLayout direction="row" gap={24} alignItems="start">
        <FlexLayoutItem>
          <FunctionBlock
            size={{ x: { kind: 'fixed', value: 220 } }}
            name="findUser"
            params={[{ name: 'id', type: 'string' }]}
            body="return index.get(id)"
            returns="User | undefined"
          />
        </FlexLayoutItem>
        <FlexLayoutItem>
          <LogicBlock
            size={{ x: { kind: 'fixed', value: 220 } }}
            name="Cache Policy"
            body={[
              { label: 'hit', value: 'return cached entry' },
              { label: 'miss', value: 'fetch & populate' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>
    </Layout>
  );
}
