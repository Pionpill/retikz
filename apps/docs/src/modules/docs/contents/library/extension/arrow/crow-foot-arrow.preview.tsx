import { crowFootArrowDefinition } from '@retikz/extension';
import { Draw, Layout } from '@retikz/react';

/** 图形参数 */
export type CrowFootArrowPreviewValues = {
  length: number;
  width: number;
  strokeWidth: number;
  color: string;
};

/** 绘制示例图形 */
export const renderCrowFootArrowPreview = (values: CrowFootArrowPreviewValues) => (
  <Layout viewBox={{ x: -160, y: -70, width: 320, height: 140 }} compile={{ arrows: [crowFootArrowDefinition] }}>
    <Draw
      way={[
        [-120, 0],
        [120, 0],
      ]}
      arrow={{
        end: {
          shape: 'crowFoot',
          length: values.length,
          width: values.width,
          strokeWidth: values.strokeWidth,
          color: values.color,
        },
      }}

      style={{ stroke: '#64748b', strokeWidth: 2 }}
    />
  </Layout>
);
