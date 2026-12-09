import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';

export type PackageModulePreviewValues = {
  showDependencies: boolean;
  showInternals: boolean;
  fieldDirection: 'row' | 'column';
  hideTitles: boolean;
};

export const renderPackageModulePreview = (values: PackageModulePreviewValues) => (
  <Layout>
    <FlexLayout direction="row" gap={44} alignItems="start">
      <FlexLayoutItem>
        <PackageBlock
          id="pkg-card"
          size={{ x: { kind: 'fixed', value: 260 } }}
          name="@retikz/standard"
          note="v0.1.0"
          sectionOrder={['entries', 'modules', 'dependencies']}
          sectionFieldDirections={{ entries: values.fieldDirection, modules: values.fieldDirection }}
          hiddenSectionTitles={values.hideTitles}
          entries={[
            { name: '/shape', value: 'Circle, Rect, ...' },
            { id: 'pkg-block', name: '/block', value: 'Block & code entities' },
          ]}
          modules={[
            { name: 'collection', value: 'Array, Map, Tree' },
            { name: 'presentation', value: 'Grid, Axes, Surface' },
          ]}
          {...(values.showDependencies ? { dependencies: ['@retikz/core', '@retikz/layout'] } : {})}
        />
      </FlexLayoutItem>
      <FlexLayoutItem>
        <ModuleBlock
          id="mod-card"
          size={{ x: { kind: 'fixed', value: 250 } }}
          name="block"
          note="subpath"
          sectionFieldDirections={{ exports: values.fieldDirection, internals: values.fieldDirection }}
          hiddenSectionTitles={values.hideTitles}
          imports={['@retikz/core', '@retikz/layout']}
          exports={[
            { id: 'mod-base', name: 'Base', value: 'Block, BlockSection' },
            { name: 'Entities', value: 'TypeBlock, ClassBlock, ...' },
          ]}
          {...(values.showInternals ? { internals: [{ name: 'pipeline', value: 'compileBlock()' }] } : {})}
        />
      </FlexLayoutItem>
    </FlexLayout>
    <Draw
      way={[{ id: 'pkg-block', anchor: 'out' }, '-|-', { id: 'mod-card', anchor: 'left' }]}
      arrow="->"
      style={{ stroke: 'gray', dashPattern: [4, 3] }}
    />
  </Layout>
);
