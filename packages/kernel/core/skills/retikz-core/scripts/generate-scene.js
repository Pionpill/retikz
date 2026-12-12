import { writeFileSync } from 'node:fs';

// Change this list to resize the frame and generate one route per destination.
const destinations = ['Search', 'Storage', 'Analytics', 'Archive'];
const rowHeight = 72;
const height = destinations.length * rowHeight;
const children = [
  {
    type: 'node',
    id: 'source',
    position: [96, height / 2],
    text: 'Router',
    style: { fill: '#20565c', textColor: '#ffffff' },
  },
];

for (const [index, text] of destinations.entries()) {
  const id = `target-${index}`;
  const y = (index + 0.5) * rowHeight;
  children.push(
    { type: 'node', id, position: [384, y], text },
    {
      type: 'path',
      arrow: { end: { shape: 'stealth' } },
      children: [
        { type: 'step', kind: 'move', to: { id: 'source', anchor: 'right' } },
        {
          type: 'step',
          kind: 'cubic',
          control1: [224, height / 2],
          control2: [256, y],
          to: { id, anchor: 'left' },
        },
      ],
    },
  );
}

const group = {
  type: 'scope',
  defaults: {
    node: {
      layout: { minimumSize: { width: 128, height: 44 } },
      cornerRadius: 8,
      style: { fill: '#e5f2f1', stroke: '#20565c', textColor: '#183b39', font: { size: 16 } },
    },
    path: { style: { stroke: '#486476', strokeWidth: 2 } },
  },
  children,
};

const scene = { type: 'scene', version: 1, viewBox: { x: 0, y: 0, width: 480, height }, children: [group] };
writeFileSync('scene.json', JSON.stringify(scene), 'utf8');
