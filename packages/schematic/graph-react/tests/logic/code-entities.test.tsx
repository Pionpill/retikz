import { convertReactToInputScene, Draw } from '@retikz/react';
import { InstanceBlock } from '@retikz/standard-react/block';
import { compileToScene, renderToSvg } from '@retikz/vanilla';
import { describe, expect, it } from 'vitest';

import { Graph } from '../../src';

describe('Graph with Standard cards', () => {
  it('nests inside Graph with one addressable instance and a private member', () => {
    const input = convertReactToInputScene(
      <Graph>
        <InstanceBlock
          name="cache"
          id="cache"
          className="Cache"
          size={{ x: { kind: 'fixed', value: 240 } }}
          methods={['clear()']}
          attributes={[{ id: 'cache-size', name: 'size', value: 0, visibility: 'private' }]}
        />
        <Draw
          way={[
            { id: 'cache', anchor: 'right' },
            { id: 'cache-size', anchor: 'in' },
          ]}
        />
      </Graph>,
    );
    const svg = renderToSvg(compileToScene(input).scene);
    expect(svg).toContain('- size');
    expect(svg).toContain('+ clear');
  });
});
