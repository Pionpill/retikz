import { writeFileSync } from 'node:fs';

const children = [];
const node = (id, x, y, text) => ({
  type: 'node',
  id,
  position: [x, y],
  text,
});
const step = (kind, to) => ({ type: 'step', kind, to });
children.push(node('a', 70, 60, 'A'), node('b', 290, 60, 'B'), {
  type: 'path',
  children: [step('move', { id: 'a', anchor: 'right' }), step('line', { id: 'b', anchor: 'left' })],
  style: { stroke: '#486476', strokeWidth: 2 },
  arrow: { end: { shape: 'stealth' } },
  label: { text: 'edge', side: 'top', distance: 8, font: { size: 14 } },
});
const scope = {
  type: 'scope',
  defaults: {
    node: {
      layout: { minimumSize: { width: 96, height: 40 } },
      style: { fill: '#e5f2f1', textColor: '#183b39', font: { size: 16 } },
    },
  },
  children,
};
const scene = { type: 'scene', version: 1, viewBox: { x: 0, y: 0, width: 360, height: 120 }, children: [scope] };
writeFileSync('scene.json', JSON.stringify(scene), 'utf8');
