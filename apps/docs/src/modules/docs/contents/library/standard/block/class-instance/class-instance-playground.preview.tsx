import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Layout } from '@retikz/react';
import { ClassBlock, InstanceBlock } from '@retikz/standard-react/block';

export type ClassInstancePreviewValues = {
  visibilityMode: 'auto' | 'show' | 'hide';
  showStatic: boolean;
  methodsDirection: 'column' | 'row';
  showClassName: boolean;
};

export const renderClassInstancePreview = (values: ClassInstancePreviewValues) => {
  const showVisibility = values.visibilityMode === 'auto' ? undefined : values.visibilityMode === 'show';
  return (
    <Layout>
      <FlexLayout direction="row" gap={28} alignItems="start">
        <FlexLayoutItem>
          <ClassBlock
            size={{ x: { kind: 'fixed', value: 240 } }}
            name="UserStore"
            templates={['T extends User']}
            showVisibility={showVisibility}
            sectionFieldDirections={{ methods: values.methodsDirection }}
            attributes={[{ name: 'index', type: 'Map<string, T>', visibility: 'private' }]}
            staticAttributes={values.showStatic ? [{ name: 'capacity', type: 'number', value: 100 }] : undefined}
            constructor={[{ params: [{ name: 'seed', type: 'T[]', optional: true }] }]}
            methods={[
              { name: 'reindex', params: [{ name: 'rows', type: 'T[]' }], returns: 'void', visibility: 'protected' },
              {
                name: 'find',
                params: [{ name: 'id', type: 'string' }],
                returns: 'T | undefined',
                visibility: 'public',
              },
            ]}
            staticMethods={values.showStatic ? [{ name: 'empty', returns: 'UserStore<User>' }] : undefined}
          />
        </FlexLayoutItem>
        <FlexLayoutItem>
          <InstanceBlock
            size={{ x: { kind: 'fixed', value: 230 } }}
            name="activeStore"
            className={values.showClassName ? 'UserStore<Admin>' : undefined}
            showVisibility={showVisibility}
            attributes={[
              { name: 'size', type: 'number', value: 3, visibility: 'public' },
              { name: 'ready', value: true, visibility: 'public' },
            ]}
            constructors={[{ params: [{ name: 'seed', defaultValue: '[]' }] }]}
          />
        </FlexLayoutItem>
      </FlexLayout>
    </Layout>
  );
};
