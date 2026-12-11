import { Layout, Node, Scope } from '@retikz/react';
import { Surface } from '@retikz/standard-react/presentation';

export type SurfacePlaygroundValues = {
  padding: number;
  cornerRadius: number;
  overflow: 'visible' | 'clip';
  showBackground: boolean;
  borderColor: string;
  borderWidth: number;
};

export const renderSurfacePlayground = (values: SurfacePlaygroundValues) => (
  <Layout viewBox={{ x: -120, y: -70, width: 240, height: 140 }}>
    <Surface
      padding={values.padding}
      cornerRadius={values.cornerRadius}
      overflow={values.overflow}
      background={values.showBackground ? { fill: 'dodgerblue', opacity: { fill: 0.1 } } : undefined}
      border={values.borderWidth > 0 ? { stroke: values.borderColor, strokeWidth: values.borderWidth } : undefined}
    >
      <Scope>
        <Node
          position={[0, 0]}
          text="Content"
          layout={{ minimumSize: { width: 96, height: 36 } }}
          style={{ fill: 'darkorange', opacity: { fill: 0.25 }, stroke: 'darkorange' }}
        />
        <Node
          position={[48, 22]}
          shape="circle"
          layout={{ minimumSize: 34 }}
          style={{ fill: 'dodgerblue', opacity: { fill: 0.35 }, stroke: 'dodgerblue' }}
        />
      </Scope>
    </Surface>
  </Layout>
);
