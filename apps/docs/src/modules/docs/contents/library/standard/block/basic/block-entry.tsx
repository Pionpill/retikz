import { Layout } from '@retikz/react';
import {
  Block,
  BlockContent,
  BlockHeader,
  BlockInputSection,
  BlockOutputSection,
  BlockTitle,
} from '@retikz/standard-react/block';

export default function BlockEntry() {
  return (
    <Layout>
      <Block id="webhook" size={{ x: { kind: 'fixed', value: 220 } }}>
        <BlockHeader>
          <BlockTitle>Webhook</BlockTitle>
        </BlockHeader>
        <BlockContent>
          <BlockInputSection summary="start_time" />
          <BlockOutputSection id="payload" summary="JSON" />
        </BlockContent>
      </Block>
    </Layout>
  );
}
