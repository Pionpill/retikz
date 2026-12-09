import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, LogicBlock } from '@retikz/standard-react/block';

export type FunctionLogicPreviewValues = {
  bodyMode: 'text' | 'mixed' | 'sections';
  returnsMode: 'text' | 'fields';
  showLogicTitle: boolean;
};

export const renderFunctionLogicPreview = (values: FunctionLogicPreviewValues) => {
  const fnBody =
    values.bodyMode === 'text'
      ? 'validate input, query store, format record'
      : values.bodyMode === 'mixed'
        ? [
            { id: 'step-resolve', label: 'resolveKey', value: 'normalize id & tenant' },
            { label: 'lookup', value: 'read from UserStore' },
            'return null when missing',
          ]
        : {
            sections: [
              {
                title: '1. Validate',
                items: [{ id: 'step-resolve', label: 'resolveKey', value: 'normalize id & tenant' }],
              },
              {
                title: '2. Query',
                footnote: 'Runs inside read transaction',
                items: [{ label: 'lookup', value: 'read from UserStore' }],
              },
            ],
          };

  return (
    <Layout>
      <FlexLayout direction="row" gap={44} alignItems="start">
        <FlexLayoutItem>
          <FunctionBlock
            size={{ x: { kind: 'fixed', value: 260 } }}
            name="loadUser"
            templates={['T extends User']}
            params={[
              { name: 'id', type: 'string' },
              { name: 'limit', type: 'number', optional: true, defaultValue: 20 },
            ]}
            body={fnBody}
            returns={
              values.returnsMode === 'fields'
                ? {
                    fields: [
                      { id: 'ret-user', name: 'user', type: 'T | null' },
                      { name: 'cached', type: 'boolean' },
                    ],
                  }
                : '{ user: T | null; cached: boolean }'
            }
          />
        </FlexLayoutItem>
        <FlexLayoutItem>
          <LogicBlock
            id="policy-card"
            size={{ x: { kind: 'fixed', value: 230 } }}
            name="Key Normalization"
            {...(values.showLogicTitle ? { sectionTitles: { body: 'Rules' } } : {})}
            body={[
              { id: 'rule-trim', label: 'trim', value: 'strip whitespace' },
              { label: 'prefix', value: 'prepend tenant id' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>
      {values.bodyMode !== 'text' && (
        <Draw
          way={[
            { id: 'step-resolve', anchor: 'out' },
            { id: 'rule-trim', anchor: 'in' },
          ]}
          arrow="->"
          style={{ stroke: 'gray', dashPattern: [4, 3] }}
        />
      )}
    </Layout>
  );
};
