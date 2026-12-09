import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';

export default function PackageModuleEntry() {
  return (
    <Layout>
      <FlexLayout direction="row" gap={24} alignItems="start">
        <FlexLayoutItem>
          <PackageBlock
            size={{ x: { kind: 'fixed', value: 230 } }}
            name="@retikz/standard"
            note="v0.1.0"
            entries={['/shape', '/block']}
            dependencies={['@retikz/core']}
          />
        </FlexLayoutItem>
        <FlexLayoutItem>
          <ModuleBlock
            size={{ x: { kind: 'fixed', value: 230 } }}
            name="block"
            exports={['Block', 'TypeBlock', 'PackageBlock']}
          />
        </FlexLayoutItem>
      </FlexLayout>
    </Layout>
  );
}
