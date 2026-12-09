import { Layout, Node } from '@retikz/react';
import {
  Block,
  BlockContent,
  BlockDescription,
  BlockField,
  BlockHeader,
  BlockSection,
  BlockTitle,
} from '@retikz/standard-react/block';

export type BlockLayoutPreviewValues = {
  color: string;
  showNote: boolean;
  fieldDirection: 'row' | 'column';
  columnRatio: '1:2' | '1:1' | '2:3';
  hideTitle: boolean;
  showFootnote: boolean;
};

const ratioMap: Record<BlockLayoutPreviewValues['columnRatio'], [number, number]> = {
  '1:2': [1, 2],
  '1:1': [1, 1],
  '2:3': [2, 3],
};

export const renderBlockLayoutPreview = (values: BlockLayoutPreviewValues) => (
  <Layout>
    <Block
      id="webhook"
      color={values.color}
      note={values.showNote ? 'v2' : undefined}
      size={{ x: { kind: 'fixed', value: 260 } }}
    >
      <BlockHeader prefix={<Node text="↧" />} suffix={<Node text="HTTP" />}>
        <BlockTitle>Webhook</BlockTitle>
        <BlockDescription>Handles incoming requests</BlockDescription>
      </BlockHeader>
      <BlockContent>
        <BlockSection
          title="Configuration"
          hideTitle={values.hideTitle}
          fieldDirection={values.fieldDirection}
          columnRatio={ratioMap[values.columnRatio]}
          footnote={values.showFootnote ? 'Signed with HMAC-SHA256' : undefined}
        >
          <BlockField label="Method" value={{ text: 'POST', style: { font: { weight: 600 } } }} />
          <BlockField label="Endpoint" value="/api/flow/webhook" />
          <BlockField label="Auth" value="Optional API key" />
        </BlockSection>
      </BlockContent>
    </Block>
  </Layout>
);
