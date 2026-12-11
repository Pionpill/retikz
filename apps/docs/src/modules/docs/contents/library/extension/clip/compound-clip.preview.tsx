import { circleClipDefinition, compoundClipDefinition } from '@retikz/extension';
import { Layout, Node, Scope } from '@retikz/react';

/** 图形参数 */
export type CompoundClipPreviewValues = {
  fillRule: 'evenodd' | 'nonzero';
  offset: number;
  radius: number;
};

/** 绘制示例图形 */
export const renderCompoundClipPreview = (values: CompoundClipPreviewValues) => (
  <Layout
    viewBox={{ x: -165, y: -100, width: 330, height: 200 }}
    compile={{ clips: [compoundClipDefinition, circleClipDefinition] }}
  >
    <Node
      position={[0, 0]}
      shape="rectangle"
      style={{ fill: '#f8fafc', stroke: '#cbd5e1', strokeWidth: 1, dashPattern: [4, 3] }}
      layout={{ minimumSize: { width: 300, height: 170 } }}
    />
    <Scope
      clip={{
        kind: 'compound',
        params: {
          fillRule: values.fillRule,
          children: [
            { kind: 'circle', params: { cx: -values.offset / 2, cy: 0, r: values.radius } },
            { kind: 'circle', params: { cx: values.offset / 2, cy: 0, r: values.radius } },
          ],
        },
      }}
    >
      <Node
        position={[0, 0]}
        shape="rectangle"
        style={{
          stroke: 'none',
          fill: {
            kind: 'pattern',
            shape: 'lines',
            background: '#cffafe',
            color: '#8cf0fb',
            size: 16,
            strokeWidth: 4.5,
            rotation: 55,
          },
        }}
        layout={{ minimumSize: { width: 300, height: 170 } }}
      />
    </Scope>
  </Layout>
);
