import type { IRPathMark } from '@retikz/core';
import { extensionMarkDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

type SymbolItem = Readonly<{
  label: string;
  mark: Omit<IRPathMark, 'pos'>;
}>;

const ROW_ONE: ReadonlyArray<SymbolItem> = [
  { label: 'oplus', mark: { shape: 'oplus', scale: 1.5, color: '#2563eb' } },
  { label: 'otimes', mark: { shape: 'otimes', scale: 1.5, color: '#2563eb' } },
  { label: 'asterisk', mark: { shape: 'asterisk', scale: 1.5, color: '#0f766e' } },
  { label: 'dash', mark: { shape: 'dash', scale: 1.5, color: '#0f766e' } },
  { label: 'openStar', mark: { shape: 'openStar', scale: 1.5, color: '#d97706' } },
  { label: 'bullseye', mark: { shape: 'bullseye', scale: 1.5, color: '#dc2626' } },
];

const ROW_TWO: ReadonlyArray<SymbolItem> = [
  { label: 'triangle', mark: { shape: 'triangle', scale: 1.5, color: '#2563eb' } },
  { label: 'openTriangle', mark: { shape: 'openTriangle', scale: 1.5, color: '#2563eb' } },
  { label: 'pentagon', mark: { shape: 'pentagon', scale: 1.5, color: '#7c3aed' } },
  { label: 'openPentagon', mark: { shape: 'openPentagon', scale: 1.5, color: '#7c3aed' } },
  { label: 'halfCircle', mark: { shape: 'halfCircle', scale: 1.5, color: '#0891b2', params: { side: 'left' } } },
];

/** 展示 11 种几何与科学符号标记 */
const SymbolMarksDemo: FC = () => (
  <Layout viewBox={{ x: -260, y: -70, width: 520, height: 165 }} compile={{ marks: extensionMarkDefinitions }}>
    {ROW_ONE.map((item, index) => {
      const x = -205 + index * 82;
      return (
        <Draw
          key={`r1-${item.label}`}
          way={[
            [x - 26, -34],
            [x + 26, -34],
          ]}
          marks={[{ pos: 0.5, ...item.mark }]}
          style={{ stroke: '#cbd5e1', strokeWidth: 1.5 }}
        />
      );
    })}
    {ROW_ONE.map((item, index) => (
      <Node key={`t1-${item.label}`} position={[-205 + index * 82, -10]} style={{ fill: 'none', stroke: 'none' }}>
        <Text font={{ size: 10 }} fill="#475569">
          {item.label}
        </Text>
      </Node>
    ))}
    {ROW_TWO.map((item, index) => {
      const x = -180 + index * 90;
      return (
        <Draw
          key={`r2-${item.label}`}
          way={[
            [x - 28, 38],
            [x + 28, 38],
          ]}
          marks={[{ pos: 0.5, ...item.mark }]}
          style={{ stroke: '#cbd5e1', strokeWidth: 1.5 }}
        />
      );
    })}
    {ROW_TWO.map((item, index) => (
      <Node key={`t2-${item.label}`} position={[-180 + index * 90, 62]} style={{ fill: 'none', stroke: 'none' }}>
        <Text font={{ size: 10 }} fill="#475569">
          {item.label}
        </Text>
      </Node>
    ))}
  </Layout>
);

export default SymbolMarksDemo;
