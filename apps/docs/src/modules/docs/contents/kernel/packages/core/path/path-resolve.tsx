import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { pathResolveI18n } from './path-resolve.i18n';

/** Path 声明解析 Block 流程图的语言 */
export type PathResolveProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 resolvePath 的输入、策略校验、定义绑定子块与输出 */
const PathResolve: FC<PathResolveProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathResolveI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={32} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="pr-ir"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="IRPathBase"
                description={t.irDesc}
                sectionTitles={{ attributes: 'Attributes (part)' }}
                attributes={[
                  { name: 'kind?', type: 'string' },
                  { name: 'children?', type: 'IRStep[]' },
                  { name: 'style?', type: 'IRPathStyle' },
                  { name: 'arrow?', type: 'IRPathArrow' },
                  { name: 'label?', type: 'IRPathLabel | IRPathLabel[]' },
                  { name: 'marks?', type: 'IRPathMark[]' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="pr-ctx"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="PathResolveContext"
                description={t.ctxDesc}
                sectionTitles={{ attributes: 'Attributes (part)' }}
                attributes={[
                  { name: 'scopeDefaults?', type: 'MergedScopeDefaults' },
                  { name: 'mode', type: 'ThemeMode' },
                  { name: 'pathRegistry', type: 'ProviderRegistry' },
                  { name: 'arrowRegistry', type: 'ProviderRegistry' },
                  { name: 'markRegistry?', type: 'ProviderRegistry' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FunctionBlock
            id="fn-resolve-path"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="resolvePath"
            description={t.rpDesc}
            sectionIds={{ returns: 'pr-ret-sec' }}
            sectionFieldDirections={{ body: 'column' }}
            params={[
              { id: 'rp-in', name: 'path', type: 'IRPathBase' },
              { id: 'rp-ctx', name: 'context', type: 'PathResolveContext' },
            ]}
            body={[...t.rpBody]}
            returns="PathResolution"
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={18}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-def"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="resolvePathDefinition"
                description={t.defDesc}
                hiddenSectionTitles={true}
                params={[
                  { name: 'path', type: 'kind? / fields' },
                  { name: 'context', type: 'pathRegistry' },
                ]}
                body={[...t.defBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="pr-out"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="PathResolution"
                description={t.outDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'canon', type: 'CanonicalPath' },
                  { name: 'definition', type: 'AnyPathDefinition' },
                  { name: 'stroke?', type: 'StrokeProviderBindings' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'pr-ir', anchor: 'right' }, '-|-', { id: 'rp-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'pr-ctx', anchor: 'right' }, '-|-', { id: 'rp-ctx', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'rp-def', anchor: 'out' }, '-|-', { id: 'fn-def', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'pr-ret-sec', anchor: 'right' }, '-|-', { id: 'pr-out', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default PathResolve;
