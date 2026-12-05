import { defineTheme } from '@retikz/core';
import { Layout } from '@retikz/react';
import {
  CodeBlockPropsSchema,
  CodeLogicSchema,
  blockHeader,
  blockTitle,
  blockDescription,
  blockField,
  blockSection,
  createCodeBlockContribution,
  defineCodeBlock,
} from '@retikz/standard/block';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import type { FC } from 'react';
import type { infer as ZodInfer } from 'zod';
import { literal } from 'zod';

import type { Lang } from '@/i18n';

import { codeBlockExtensionI18n } from './code-block-extension.i18n';

const ServiceSchema = CodeBlockPropsSchema.safeExtend({
  namespace: literal('example'),
  type: literal('serviceBlock'),
  logic: CodeLogicSchema,
});

type ServiceSource = ZodInfer<typeof ServiceSchema>;

const service = defineCodeBlock({
  namespace: 'example',
  type: 'serviceBlock',
  schema: ServiceSchema,
  resolveTokens: theme => ({
    textColor: theme.mode === 'dark' ? '#e2e8f0' : '#0f172a',
    sectionBackground: { fill: theme.mode === 'dark' ? '#243047' : '#eaf0f8' },
  }),
  compose: (source, { codeBlockTokens: tokens }) => [
    blockHeader({
      prefix:
        source.icon === null
          ? undefined
          : (source.icon ?? { type: 'node', text: 'S', style: { textColor: tokens.accentColor } }),
      suffix: source.trail === null ? undefined : (source.trail ?? { type: 'node', text: 'service' }),
      children: [
        blockTitle({ text: source.name, style: { textColor: tokens.textColor } }),
        ...(source.description ? [blockDescription({ text: source.description })] : []),
      ],
    }),
    blockSection({
      id: source.logic.id,
      title: source.logic.title,
      background: tokens.sectionBackground,
      children: (source.logic.body.kind === 'text'
        ? [source.logic.body.text]
        : source.logic.body.steps.map((step, i) => i + 1 + '. ' + step)
      ).map(text =>
        blockField({
          value: { text, style: { textColor: tokens.textColor, font: { family: tokens.codeFontFamily } } },
        }),
      ),
    }),
  ],
});

const coreStyle = defineTheme({ name: 'service-example', resolve: () => ({}) });
const contribution = createCodeBlockContribution(service);

const adapter: InputEmbedAdapter<ServiceSource> = {
  kind: 'example.serviceBlock',
  lower: source => ({ node: { ...source }, providerDependencies: contribution }),
};

const ServiceView: FC<ServiceSource> = () => null;

const ServiceBlock = Object.assign(ServiceView, {
  displayName: 'ServiceBlock',
  isTier2Embeddable: true,
  inputEmbedAdapter: adapter,
});

// This custom entity has no Docs Vanilla converter; keep the complete React source.
export const previewSource = { deriveIR: false };

/** Language used for the example content. */
export type CodeBlockExtensionProps = { lang?: Lang };

/** Compose the same entity under local light and dark themes. */
const Demo: FC<CodeBlockExtensionProps> = props => {
  const { lang } = props;
  const i18n = codeBlockExtensionI18n[lang ?? 'zh'];

  return (
    <Layout viewBox={{ x: -12, y: -12, width: 584, height: 190 }} compile={{ themeDefinitions: [coreStyle] }}>
      {(['light', 'dark'] as const).map((mode, index) => (
        <ServiceBlock
          key={mode}
          namespace="example"
          type="serviceBlock"
          id={mode}
          localNamespace
          name="UserService"
          description={i18n.description}
          size={{ x: { kind: 'fixed', value: 270 }, y: { kind: 'content' } }}
          theme={{ name: coreStyle.name, mode }}
          position={[index * 290, 0]}
          logic={{
            id: 'logic',
            title: i18n.title,
            body: { kind: 'steps', steps: i18n.steps },
          }}
        />
      ))}
    </Layout>
  );
};

export default Demo;
