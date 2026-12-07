import { describe, expect, it } from 'vitest';

import { getPreviewControlFields } from '@/modules/docs/components/component-preview/controls';
import { buildPreviewIR } from '@/modules/docs/components/component-preview/utils';
import { previewSource } from '@/modules/docs/contents/library/extension/shape/hexagon-example';
import { createPreviewControlContract } from '@/modules/docs/contents/library/extension/shape/hexagon-example.controls';

const hexagonZh = createPreviewControlContract('zh');
const hexagonEn = createPreviewControlContract('en');

describe('Standard 六边形控件', () => {
  it('用固定 user-unit 肩深替代随总宽增长的肩部比例', () => {
    expect(
      getPreviewControlFields(hexagonZh.controls).map(field => ({
        kind: field.kind,
        id: field.id,
        defaultValue: field.defaultValue,
      })),
    ).toEqual([
      { kind: 'range', id: 'shoulderDepth', defaultValue: 12 },
      { kind: 'range', id: 'cornerRadius', defaultValue: 4 },
    ]);
    expect(hexagonZh.canonicalValues).toEqual({ shoulderDepth: 12, cornerRadius: 4 });
    expect(hexagonEn.canonicalValues).toEqual(hexagonZh.canonicalValues);

    const canonicalIR = buildPreviewIR(() => previewSource.canonicalRender?.() ?? null).ir;

    expect(JSON.stringify(canonicalIR)).toContain('"shoulderDepth":12');
    expect(JSON.stringify(canonicalIR)).not.toContain('shoulderRatio');
  });
});
