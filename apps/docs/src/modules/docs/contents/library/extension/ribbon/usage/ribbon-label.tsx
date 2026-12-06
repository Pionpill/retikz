import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { defineControlledPreview } from '@/modules/docs/preview';

import { createPreviewControlContract, previewControlContract } from './ribbon-label.controls';
import { renderRibbonLabelPreview } from './ribbon-label.preview';

export { createPreviewControlContract };
export const previewControls = previewControlContract.controls;

const createPreview = (lang: Lang) =>
  defineControlledPreview(createPreviewControlContract(lang), values => renderRibbonLabelPreview(values, lang));

const previews = { zh: createPreview('zh'), en: createPreview('en') };

export const previewSource = previews.zh.source;

/** Ribbon 标注双语预览属性 */
export type RibbonLabelDemoProps = { lang?: Lang };

/** Ribbon 标注属性 playground */
const Demo: FC<RibbonLabelDemoProps> = props => {
  const Preview = previews[props.lang ?? 'zh'].Component;
  return <Preview />;
};
export default Demo;
