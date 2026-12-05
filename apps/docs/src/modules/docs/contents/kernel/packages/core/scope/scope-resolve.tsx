import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { scopeResolveI18n } from './scope-resolve.i18n';

/** Scope 声明解析 Block 流程图的语言 */
export type ScopeResolveProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 resolveScope 的输入、继承复用子块与规范化产物 */
const ScopeResolve: FC<ScopeResolveProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeResolveI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={30} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={10}>
            <FlexLayoutItem>
              <TypeBlock
                id="sr-ir"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="InputScopeCompile"
                description={t.irDesc}
                sectionTitles={{ attributes: 'Attributes (part)' }}
                attributes={[
                  { name: 'defaults?', type: 'IRScopeDefaults' },
                  { name: 'theme?', type: 'IRTheme' },
                  { name: 'boundingShape?', type: 'ScopeBoundingShape' },
                  { name: 'position?', type: 'IRScopePosition' },
                  { name: 'transforms?', type: 'IRTransform[]' },
                  { name: 'clip?', type: 'IRClip' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="sr-ctx"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="ScopeResolveContext"
                description={t.ctxDesc}
                sectionTitles={{ attributes: 'Attributes (part)' }}
                attributes={[
                  { name: 'parent', type: 'CanonicalScopeInheritance' },
                  { name: 'nodeDistance', type: 'number' },
                  { name: 'themeRegistry', type: 'ProviderRegistry' },
                  { name: 'shapeRegistry', type: 'ProviderRegistry' },
                  { name: 'clipRegistry', type: 'ProviderRegistry' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FunctionBlock
            id="fn-resolve-scope"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="resolveScope"
            description={t.rsDesc}
            sectionIds={{ returns: 'sr-ret-sec' }}
            sectionFieldDirections={{ body: 'column' }}
            params={[
              { id: 'rs-in', name: 'input', type: 'InputScopeCompile' },
              { id: 'rs-ctx', name: 'context', type: 'ScopeResolveContext' },
            ]}
            body={[...t.rsBody]}
            returns="CanonicalScope"
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-inh"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="resolveScopeInheritance"
                description={t.inhDesc}
                hiddenSectionTitles={true}
                params={[
                  { name: 'scope', type: 'defaults? / theme?' },
                  { name: 'parent', type: 'CanonicalScopeInheritance?' },
                ]}
                body={[...t.inhBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="sr-out"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="CanonicalScope"
                description={t.outDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'inheritance', type: 'CanonicalScopeInheritance' },
                  { name: 'localNamespace', type: 'boolean' },
                  { name: 'envelope', type: 'CanonicalScopeEnvelope' },
                  { name: 'transform', type: 'CanonicalScopeTransform' },
                  { name: 'style / clip?', type: 'Style · ClipResolution' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'sr-ir', anchor: 'right' }, '-|-', { id: 'rs-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'sr-ctx', anchor: 'right' }, '-|-', { id: 'rs-ctx', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'rs-inh', anchor: 'out' }, '-|-', { id: 'fn-inh', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'sr-ret-sec', anchor: 'right' }, '-|-', { id: 'sr-out', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default ScopeResolve;
