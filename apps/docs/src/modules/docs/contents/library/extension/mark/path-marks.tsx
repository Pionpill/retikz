import { extensionMarkDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

const CAPTION_STYLE = { fill: 'none', stroke: 'none' } as const;

/** 展示 ticks、chevrons 与 breakMark 的参数化沿线记号 */
const PathMarksDemo: FC = () => (
  <Layout viewBox={{ x: -240, y: -75, width: 480, height: 155 }} compile={{ marks: extensionMarkDefinitions }}>
    <Draw
      way={[
        [-195, -42],
        [195, -42],
      ]}
      marks={[
        { pos: 0.2, shape: 'ticks', scale: 1.5, color: '#2563eb', params: { count: 1 } },
        { pos: 0.5, shape: 'ticks', scale: 1.5, color: '#2563eb', params: { count: 2 } },
        { pos: 0.8, shape: 'ticks', scale: 1.5, color: '#0f766e', params: { count: 1, angle: 30 } },
      ]}
      style={{ stroke: '#64748b', strokeWidth: 1.5 }}
    />
    <Node position={[-117, -20]} style={CAPTION_STYLE}>
      <Text font={{ size: 10 }} fill="#475569">
        ticks (1)
      </Text>
    </Node>
    <Node position={[0, -20]} style={CAPTION_STYLE}>
      <Text font={{ size: 10 }} fill="#475569">
        ticks (2)
      </Text>
    </Node>
    <Node position={[117, -20]} style={CAPTION_STYLE}>
      <Text font={{ size: 10 }} fill="#475569">
        ticks (angle: 30)
      </Text>
    </Node>

    <Draw
      way={[
        [-195, 18],
        [195, 18],
      ]}
      marks={[
        { pos: 0.25, shape: 'chevrons', scale: 1.5, color: '#ea580c', params: { count: 2 } },
        { pos: 0.75, shape: 'chevrons', scale: 1.5, color: '#ea580c', params: { count: 3 } },
      ]}
      style={{ stroke: '#64748b', strokeWidth: 1.5 }}
    />
    <Node position={[-98, 40]} style={CAPTION_STYLE}>
      <Text font={{ size: 10 }} fill="#475569">
        chevrons (2)
      </Text>
    </Node>
    <Node position={[98, 40]} style={CAPTION_STYLE}>
      <Text font={{ size: 10 }} fill="#475569">
        chevrons (3)
      </Text>
    </Node>

    <Draw
      way={[
        [-195, 62],
        [-20, 62],
      ]}
      marks={[{ pos: 0.5, shape: 'breakMark', scale: 1.6, color: '#7c3aed', params: { style: 'wave' } }]}
      style={{ stroke: '#64748b', strokeWidth: 1.5 }}
    />
    <Draw
      way={[
        [20, 62],
        [195, 62],
      ]}
      marks={[{ pos: 0.5, shape: 'breakMark', scale: 1.6, color: '#7c3aed', params: { style: 'zigzag' } }]}
      style={{ stroke: '#64748b', strokeWidth: 1.5 }}
    />
  </Layout>
);

export default PathMarksDemo;
