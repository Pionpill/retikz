import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { namespaceStackI18n } from './namespace-stack.i18n';

/** NamespaceStack Block 图的显示语言 */
export type NamespaceStackDiagramProps = { lang?: Lang };

/** 用 ClassBlock 与 TypeBlock 展示 NamespaceStack 的内部栈结构、关键方法与帧条目契约 */
const NamespaceStackDiagram: FC<NamespaceStackDiagramProps> = props => {
  const { lang = 'zh' } = props;
  const t = namespaceStackI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={32} alignItems="start">
        <FlexLayoutItem>
          <ClassBlock
            id="ns-cls"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="NamespaceStack"
            description={t.stackDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { id: 'ns-f-frames', name: 'frameStack', type: 'NamespaceFrame[]' },
              { name: 'scopeAncestorStack', type: '{ scopeId: string; id?: string }[]' },
              { name: 'currentPhase', type: "'registering' | 'resolving'" },
            ]}
            methods={[
              { name: 'pushFrame / popFrame', returns: 'void' },
              { name: 'enterScope / leaveScope', params: ['id?'], returns: 'string | void' },
              { name: 'register', params: ['id', 'entry'], returns: 'boolean' },
              { name: 'replaceGeometry', params: ['id', 'geo', 'depth'], returns: 'boolean' },
              { name: 'lookupReference', params: ['id', 'kind?'], returns: 'NamespaceEntry?' },
              { name: 'fork', params: ['options?'], returns: 'NamespaceStack' },
              { name: 'observeReferences', params: ['observe', 'fn'], returns: 'T' },
              { name: 'captureFrameChanges', params: ['fn'], returns: 'NamespaceFrameChange[]' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={28}>
            <FlexLayoutItem>
              <TypeBlock
                id="ns-frame"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="NamespaceFrame"
                description={t.frameDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'identity', type: 'CompileNamespaceKey' },
                  { id: 'ns-f-entry', name: 'entryMap', type: 'Map<string, NamespaceEntry>' },
                  { name: 'pathMap', type: 'Map<string, PropertyPath[]>' },
                ]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <TypeBlock
                id="ns-entry"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="NamespaceEntry"
                description={t.entryDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'geometry', type: 'CompiledReferenceGeometry' },
                  { name: 'irPath', type: 'PropertyPath' },
                  { name: 'state', type: "'resolved' | 'scope-placeholder'" },
                  { name: 'producer?', type: 'object' },
                  { name: 'scopeId?', type: 'string' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'ns-f-frames', anchor: 'out' }, '-|-', { id: 'ns-frame', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[
          { id: 'ns-frame', anchor: 'bottom' },
          { id: 'ns-entry', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default NamespaceStackDiagram;
