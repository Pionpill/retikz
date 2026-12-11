import { circleClipDefinition, ellipseClipDefinition } from '@retikz/extension';
import { Layout, Node, Scope, Text } from '@retikz/react';

const clippedContent = (centerX: number, background: string, stripe: string) => (
  <Node
    position={[centerX, 0]}
    shape="rectangle"
    style={{
      stroke: 'none',
      fill: {
        kind: 'pattern',
        shape: 'lines',
        background,
        color: stripe,
        size: 16,
        strokeWidth: 4.5,
        rotation: 55,
      },
    }}
    layout={{ minimumSize: { width: 170, height: 150 } }}
  />
);

const sourceBoundary = (centerX: number) => (
  <Node
    position={[centerX, 0]}
    shape="rectangle"
    style={{ fill: '#f8fafc', stroke: '#cbd5e1', strokeWidth: 1, dashPattern: [4, 3] }}
    layout={{ minimumSize: { width: 170, height: 150 } }}
  />
);

/** 图形参数 */
export type CircleEllipseClipPreviewValues = {
  circleRadius: number;
  ellipseRadiusX: number;
  ellipseRadiusY: number;
};

/** 绘制示例图形 */
export const renderCircleEllipseClipPreview = (values: CircleEllipseClipPreviewValues) => (
  <Layout
    viewBox={{ x: -220, y: -110, width: 440, height: 220 }}
    compile={{ clips: [circleClipDefinition, ellipseClipDefinition] }}
  >
    {sourceBoundary(-105)}
    <Scope clip={{ kind: 'circle', params: { cx: -105, cy: 0, r: values.circleRadius } }}>
      {clippedContent(-105, '#dbeafe', '#b3d4fc')}
    </Scope>
    {sourceBoundary(105)}
    <Scope
      clip={{
        kind: 'ellipse',
        params: {
          cx: 105,
          cy: 0,
          rx: values.ellipseRadiusX,
          ry: values.ellipseRadiusY,
        },
      }}
    >
      {clippedContent(105, '#dcfce7', '#a7f3c0')}
    </Scope>
    <Node position={[-105, 92]} style={{ fill: 'none', stroke: 'none' }}>
      <Text font={{ size: 12 }} fill="#334155">
        circle
      </Text>
    </Node>
    <Node position={[105, 92]} style={{ fill: 'none', stroke: 'none' }}>
      <Text font={{ size: 12 }} fill="#334155">
        ellipse
      </Text>
    </Node>
  </Layout>
);
