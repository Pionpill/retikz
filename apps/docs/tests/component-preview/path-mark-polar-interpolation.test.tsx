import { describe, expect, it } from 'vitest';

import type { PreviewControlValues } from '@/modules/docs/components/component-preview';
import { PreviewControlStateContext } from '@/modules/docs/components/component-preview/context';
import { getPreviewControlFields } from '@/modules/docs/components/component-preview/controls';
import { previewControlContract as chineseContract } from '@/modules/docs/contents/viz/plot/mark/path/line-radar.controls';
import PolarInterpolationDemo from '@/modules/docs/contents/viz/plot/mark/path/line-radar.demo';
import { previewControlContract as englishContract } from '@/modules/docs/contents/viz/plot/mark/path/line-radar.en.controls';

// @vitest-environment jsdom
import { mountedMarkup } from '../../../../packages/kernel/react/tests/helpers/mounted-markup';

const renderWithValues = (values: Readonly<PreviewControlValues>): string =>
  mountedMarkup(
    <PreviewControlStateContext.Provider
      value={{
        canonicalValues: chineseContract.canonicalValues,
        values,
        setValue: () => undefined,
        applyValues: () => undefined,
        reset: () => undefined,
      }}
    >
      <PolarInterpolationDemo />
    </PreviewControlStateContext.Provider>,
  );

describe('PathMark 极坐标插值控件', () => {
  it('为各图提供独立的坐标插值并以 chord 与 polar 作为标准对比', () => {
    const fields = getPreviewControlFields(chineseContract.controls);

    expect(fields.map(field => field.id)).toEqual([
      'line-radar-left-coordinate-interpolation',
      'line-radar-right-coordinate-interpolation',
      'line-radar-closed',
    ]);
    expect(chineseContract.canonicalValues).toEqual({
      'line-radar-left-coordinate-interpolation': 'chord',
      'line-radar-right-coordinate-interpolation': 'polar',
      'line-radar-closed': true,
    });
    expect(englishContract.canonicalValues).toEqual(chineseContract.canonicalValues);

    const canonical = renderWithValues(chineseContract.canonicalValues);

    expect(
      renderWithValues({
        ...chineseContract.canonicalValues,
        'line-radar-left-coordinate-interpolation': 'polar',
      }),
    ).not.toBe(canonical);
    expect(
      renderWithValues({
        ...chineseContract.canonicalValues,
        'line-radar-right-coordinate-interpolation': 'chord',
      }),
    ).not.toBe(canonical);
  });
});
