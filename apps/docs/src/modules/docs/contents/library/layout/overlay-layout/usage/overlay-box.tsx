import { layoutGuides } from '@retikz/layout';
import { OverlayLayout, OverlayLayoutItem } from '@retikz/layout-react';
import { Layout, Node } from '@retikz/react';
import type { FC } from 'react';

import { defineOverlayPreview } from '../preview';
import { previewControlContract } from './overlay-box.controls';

export { createPreviewControlContract } from './overlay-box.controls';
export const previewControls = previewControlContract.controls;

const preview = defineOverlayPreview(previewControlContract, values => (
  <Layout>
    <OverlayLayout
      guides={layoutGuides}
      size={{ x: { kind: 'fixed', value: values.width }, y: { kind: 'fixed', value: values.height } }}
      padding={values.padding}
    >
      <OverlayLayoutItem justifySelf="start" alignSelf="start">
        <Node text="First Node" style={{ stroke: 'dodgerblue' }} />
      </OverlayLayoutItem>
      <OverlayLayoutItem justifySelf="end" alignSelf="end">
        <Node text="Secondary Node" style={{ stroke: 'darkorange' }} />
      </OverlayLayoutItem>
    </OverlayLayout>
  </Layout>
));

export const previewSource = preview.source;

/** 本节 API 的交互示例，所有入口共享场景与检查配置 */
const Demo: FC = preview.Component;
export default Demo;
