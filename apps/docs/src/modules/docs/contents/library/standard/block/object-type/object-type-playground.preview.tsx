import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ObjectBlock, TypeBlock } from '@retikz/standard-react/block';

export type ObjectTypePreviewValues = {
  typeMode: 'structure' | 'definition';
  showTemplates: boolean;
  hideSectionTitles: boolean;
  methodsFirst: boolean;
};

export const renderObjectTypePreview = (values: ObjectTypePreviewValues) => (
  <Layout>
    <FlexLayout direction="row" gap={40} alignItems="start">
      <FlexLayoutItem>
        {values.typeMode === 'definition' ? (
          <TypeBlock
            id="type-card"
            size={{ x: { kind: 'fixed', value: 230 } }}
            name="IndexKey"
            note="alias"
            {...(values.showTemplates ? { templates: ['K extends string'] } : {})}
            definition="K | `${K}:${number}`"
            hiddenSectionTitles={values.hideSectionTitles}
          />
        ) : (
          <TypeBlock
            id="type-card"
            size={{ x: { kind: 'fixed', value: 230 } }}
            name="UserIndex"
            note="extends Base"
            {...(values.showTemplates ? { templates: ['T extends User'] } : {})}
            {...(values.methodsFirst ? { sectionOrder: ['templates', 'methods', 'attributes'] } : {})}
            hiddenSectionTitles={values.hideSectionTitles}
            attributes={[
              { id: 'type-size', name: 'size', type: 'number' },
              { name: 'readonly', type: 'boolean', optional: true },
            ]}
            methods={[{ name: 'get', params: [{ name: 'id', type: 'string' }], returns: 'T | undefined' }]}
          />
        )}
      </FlexLayoutItem>
      <FlexLayoutItem>
        <ObjectBlock
          id="obj-card"
          size={{ x: { kind: 'fixed', value: 230 } }}
          name="activeIndex"
          {...(values.showTemplates ? { templates: ['User'] } : {})}
          {...(values.methodsFirst ? { sectionOrder: ['templates', 'methods', 'attributes'] } : {})}
          hiddenSectionTitles={values.hideSectionTitles}
          attributes={[
            { id: 'obj-size', name: 'size', type: 'number', value: 42 },
            { name: 'readonly', value: true },
          ]}
          methods={[{ name: 'get', params: [{ name: 'id', type: 'string' }], returns: 'User | undefined' }]}
        />
      </FlexLayoutItem>
    </FlexLayout>
    {values.typeMode === 'structure' && (
      <Draw
        way={[
          { id: 'type-size', anchor: 'out' },
          { id: 'obj-size', anchor: 'in' },
        ]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    )}
  </Layout>
);
