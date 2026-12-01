import { normalizeScene, scene } from '@retikz/vanilla';
import { describe, expect, it } from 'vitest';

import type { InputFrame } from '../src/presentation';
import { axes, frame, frameDescription, frameTitle, grid } from '../src/presentation';

const input: InputFrame = {
  padding: 12,
  border: { style: { stroke: '#0284c7', zIndex: 4 }, cornerRadius: 6 },
  headerDirection: 'vertical',
  title: frameTitle({
    text: 'Contract',
    style: { font: { family: 'serif' } },
  }),
  description: frameDescription({
    text: 'One registry contract.',
    layout: { maxTextWidth: 220 },
  }),
  children: [{ type: 'node', position: [0, 0], text: 'A' }],
};

describe('框架（）', () => {
  it('正文与两种标题分别保留作者来源，IR 不包含作者标记', () => {
    const result = normalizeScene(
      scene([
        frame({
          children: [{ type: 'node', text: 'body', authoring: 'body-site' }],
          title: { type: 'node', text: 'Title', authoring: 'title-site' },
          description: { type: 'node', text: 'Description', authoring: 'description-site' },
        }),
      ]),
    );
    expect(result.authoringSites.map(site => site.authoring)).toEqual(['body-site', 'title-site', 'description-site']);
    expect(JSON.stringify(result.ir)).not.toContain('-site');
  });

  it('正文节点可省略位置且 authoring 保留稀疏 Source', () => {
    const result = normalizeScene(scene([frame({ children: [{ type: 'node', text: 'origin' }] })]));

    expect(result.ir.children[0]).toMatchObject({ children: [{ type: 'node', text: 'origin' }] });
    expect(JSON.stringify(result.ir)).not.toContain('position');
  });

  it('验证 JSON 安全的标题和描述构建器', () => {
    expect(
      frameTitle({
        text: 'Title',
        layout: { padding: 2 },
      }),
    ).toEqual({
      text: 'Title',
      layout: { padding: 2 },
    });
    expect(
      frameDescription({
        text: '',
        style: { opacity: 0.6 },
      }),
    ).toEqual({
      text: '',
      style: { opacity: 0.6 },
    });
  });

  it('匿名 Frame 经嵌入后仍保持匿名', () => {
    const embed = frame(input);
    const normalized = normalizeScene(scene({ children: [embed] }));

    expect(embed).toMatchObject({ type: 'embed', adapter: { kind: 'standard.frame' } });
    expect(embed).not.toHaveProperty('id');
    expect(normalized.ir.children[0]).toMatchObject({
      namespace: 'standard',
      type: 'frame',
      padding: 12,
      title: { text: 'Contract', style: { font: { family: 'serif' } } },
      description: { text: 'One registry contract.', layout: { maxTextWidth: 220 } },
      children: [{ type: 'node', position: [0, 0], text: 'A' }],
    });
    expect(normalized.ir.children[0]).not.toHaveProperty('id');

    const explicit = normalizeScene(scene({ children: [frame({ ...input, id: 'frame-model' })] }));

    expect(explicit.ir.children[0]).toHaveProperty('id', 'frame-model');
  });

  it('与 Grid 和 Axes 共存，并一次性贡献所有定义', () => {
    const result = normalizeScene(
      scene({
        children: [
          grid({ bounds: { start: [-2, -1], end: [2, 1] }, line: { spacing: 1 } }),
          axes({ x: { extent: 20 }, y: { extent: 20 } }),
          frame(input),
        ],
      }),
    );

    expect(result.contributions).toHaveLength(3);
    expect(result.ir.children.map(child => child.type)).toEqual(['grid', 'axes', 'frame']);
    expect(result.ir.children[2]).toMatchObject({
      namespace: 'standard',
      type: 'frame',
      children: [{ type: 'node', position: [0, 0], text: 'A' }],
    });
    expect(result.ir.children[2]).not.toHaveProperty('id');
  });
});
