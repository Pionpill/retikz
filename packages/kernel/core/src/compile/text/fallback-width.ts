import type { TextFont } from '../../contract';

/**
 * 可打印 ASCII 字符（U+0020 至 U+007E）的水平前进量，单位为千分之一 em。
 * 数据取自 Adobe Source Sans 3 Regular（3.052R）的字形度量。
 * @see https://github.com/adobe-fonts/source-sans/blob/3.052R/OTF/SourceSans3-Regular.otf
 */
const asciiAdvances = [
  200, 289, 426, 497, 497, 824, 609, 249, 303, 303, 418, 497, 249, 311, 249, 350, 497, 497, 497, 497, 497, 497, 497,
  497, 497, 497, 249, 249, 497, 497, 497, 425, 847, 544, 588, 571, 615, 527, 494, 617, 652, 263, 480, 579, 486, 727,
  647, 664, 566, 664, 569, 534, 536, 645, 515, 786, 513, 476, 539, 303, 350, 303, 497, 500, 542, 504, 553, 456, 555,
  496, 292, 504, 544, 246, 247, 495, 255, 829, 547, 542, 555, 555, 347, 419, 338, 544, 467, 719, 446, 467, 425, 303,
  241, 303, 497,
];

const printableAscii = /^[\x20-\x7e]*$/u;
const nonPrinting = /^[\p{Mark}\p{Default_Ignorable_Code_Point}\p{Control}]+$/u;

/** 无字体引擎时的单段前进量；普通 ASCII 不需要 Unicode 分段。 */
export const estimateFallbackWidth = (text: string, font: TextFont): number => {
  const monospace = font.family?.trim().toLowerCase() === 'monospace';
  const asciiAdvance = (code: number) => (monospace ? 600 : asciiAdvances[code - 32]);
  let units = 0;
  if (printableAscii.test(text)) {
    for (let i = 0; i < text.length; i++) units += asciiAdvance(text.charCodeAt(i));
  } else {
    const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    for (const { segment } of graphemes.segment(text.normalize('NFD'))) {
      if (nonPrinting.test(segment)) continue;
      const base = segment.charCodeAt(0);
      // ASCII 基字母可带组合重音；键帽 emoji 虽以 ASCII 开头，仍按一个全宽字素。
      units += base >= 32 && base <= 126 && !segment.includes('\u20e3') ? asciiAdvance(base) : 1000;
    }
  }
  return (units / 1000) * font.size;
};
