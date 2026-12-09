import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { usePreviewControls } from '@/modules/docs/preview';

import { createPreviewControlContract, previewControlContract } from './provenance-rows.controls';
import { ProvenanceRowsPreview } from './provenance-rows.preview';

/** 控件注册基线 */
export const previewControls = previewControlContract.controls;
/** 来源表是运行时数据展示，不派生绘图 IR */
export const previewSource = { deriveIR: false };
/** 页面语言 */
export type ProvenanceRowsProps = { lang?: Lang };
const Demo: FC<ProvenanceRowsProps> = props => {
  const { lang = 'zh' } = props;
  const values = usePreviewControls(createPreviewControlContract(lang).controls);
  return <ProvenanceRowsPreview {...values} lang={lang} />;
};
export default Demo;
