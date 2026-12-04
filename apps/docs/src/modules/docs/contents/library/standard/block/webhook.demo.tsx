import { Draw, Layout, Node } from '@retikz/react';
import {
  Block,
  BlockContent,
  BlockDescription,
  BlockField,
  BlockHeader,
  BlockInputSection,
  BlockLogicSection,
  BlockOutputSection,
  BlockSection,
  BlockTitle,
} from '@retikz/standard-react/block';

export default function WebhookExample() {
  return (
    <Layout>
      <Block id="webhook">
        <BlockHeader prefix={<Node text="↧" />} suffix={<Node text="Input" />}>
          <BlockTitle>Webhook</BlockTitle>
          <BlockDescription>Handles incoming HTTP requests</BlockDescription>
        </BlockHeader>
        <BlockContent>
          <BlockSection title="Configurations" columnRatio={[2, 3]}>
            <BlockField label="Method" value={{ text: 'POST', style: { font: { weight: 600 } } }} />
            <BlockField label="Endpoint" value="/api/flow/webhook" />
            <BlockField label="Authentication" value="Optional (API key)" />
          </BlockSection>
          <BlockInputSection summary="start_time" />
          <BlockLogicSection title="Transform Logic">
            <BlockField value="user_id = token.substring(0, 8)" />
            <BlockField value="session_data = { user_id, email }" />
          </BlockLogicSection>
          <BlockOutputSection id="payload">
            <BlockField
              id="payloadField"
              label="payload"
              value={{ text: 'JSON body from request', layout: { maxTextWidth: 95 } }}
            />
            <BlockField label="headers" value="Metadata from request" />
          </BlockOutputSection>
        </BlockContent>
      </Block>
      <Draw way={[[360, 180], { id: 'payload', anchor: 'right' }]} arrow="->" style={{ stroke: 'darkorange' }} />
      <Draw way={[[-32, 270], { id: 'payloadField', anchor: 'in' }]} arrow="->" style={{ stroke: 'teal' }} />
      <Draw way={[{ id: 'payloadField', anchor: 'out' }, [360, 320]]} arrow="->" style={{ stroke: 'teal' }} />
    </Layout>
  );
}
