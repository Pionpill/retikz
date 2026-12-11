import { polygonClipDefinition } from '@retikz/extension';
import { Layout, Node, Scope } from '@retikz/react';

/** 图形参数 */
export type PolygonClipPreviewValues = {
  top: [number, number];
  right: [number, number];
  left: [number, number];
};

/** 绘制示例图形 */
export const renderPolygonClipPreview = (values: PolygonClipPreviewValues) => (
  <Layout viewBox={{ x: 0, y: 0, width: 200, height: 200 }} compile={{ clips: [polygonClipDefinition] }}>
    <Node
      position={[100, 100]}
      shape="rectangle"
      style={{ fill: '#f8fafc', stroke: '#cbd5e1', strokeWidth: 1, dashPattern: [4, 3] }}
      layout={{ minimumSize: { width: 192, height: 180 } }}
    />
    <Scope clip={{ kind: 'polygon', params: { points: [values.top, values.right, values.left] } }}>
      <Node
        position={[100, 100]}
        shape="rectangle"
        style={{
          stroke: 'none',
          fill: {
            kind: 'pattern',
            shape: 'lines',
            background: '#fef3c7',
            color: '#fde07a',
            size: 16,
            strokeWidth: 4.5,
            rotation: 55,
          },
        }}
        layout={{ minimumSize: { width: 192, height: 180 } }}
      />
    </Scope>
  </Layout>
);
