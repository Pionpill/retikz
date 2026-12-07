import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { sceneCommitI18n } from './scene-commit.i18n';

/** SceneCommit、SceneOutputPatch 与 SceneRootPatch 契约 Block 图的语言 */
export type SceneCommitProps = { lang?: Lang };

/** 用 ClassBlock 与 TypeBlock 展示 WeaveSceneOutput、SceneCommit、SceneRootPatch、SceneOutputPatch 与 SceneBinding 契约 */
const SceneCommitDiagram: FC<SceneCommitProps> = props => {
  const { lang = 'zh' } = props;
  const t = sceneCommitI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <ClassBlock
            id="sc-out"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="WeaveSceneOutput"
            description={t.outputDesc}
            sectionFieldDirections={{ attributes: 'column', methods: 'column' }}
            attributes={[
              { name: 'committed', type: 'Map<WeaveEntry, Map<slot, PublishedRow>>' },
              { name: 'ownerIdentities', type: 'WeakMap<WeaveEntry, SceneIdentity>' },
              { name: 'order / tails', type: 'WeaveLookup (doubly-linked)' },
              { name: 'captured', type: 'WeakMap<ScenePrimitive, Record>' },
            ]}
            methods={[
              { id: 'sc-m-fast', name: 'prepareRetained', params: ['changed', 'before', 'after', 'rev'] },
              { id: 'sc-m-begin', name: 'begin → finish', params: ['root', 'rev', 'changed', 'prev?'] },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="sc-commit"
                size={{ x: { kind: 'fixed', value: 290 } }}
                name="SceneCommit"
                description={t.commitDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { id: 'sc-f-snap', name: "kind: 'snapshot'", type: '{ revision, scene, identities }' },
                  { id: 'sc-f-patch', name: "kind: 'patch'", type: '{ baseRevision, revision, patches, root? }' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="sc-binding"
                size={{ x: { kind: 'fixed', value: 290 } }}
                name="SceneBinding"
                description={t.bindingDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'identity', type: 'SceneIdentity' },
                  { name: 'semanticOwner', type: 'SceneIdentity' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="sc-root"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="SceneRootPatch"
                description={t.rootDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'layout?', type: 'BoundsRect' },
                  { name: 'resources?', type: 'SceneResources' },
                  { name: 'animations?', type: 'IRAnimationTrack[]' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="sc-patch"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="SceneOutputPatch"
                description={t.patchDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ methods: 'column' }}
                methods={[
                  { name: 'insert', params: ['parent', 'before?', 'subtree'] },
                  { name: 'move', params: ['identity', 'parent', 'before?'] },
                  { id: 'sc-p-upd', name: 'update', params: ['...SceneBinding', 'primitive'] },
                  { name: 'remove', params: ['identity'] },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'sc-m-fast', anchor: 'out' }, '-|-', { id: 'sc-commit', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'sc-m-begin', anchor: 'out' }, '-|-', { id: 'sc-commit', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'sc-f-patch', anchor: 'out' }, '-|-', { id: 'sc-root', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'sc-f-patch', anchor: 'out' }, '-|-', { id: 'sc-patch', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'sc-binding', anchor: 'bottom' }, '|-', { id: 'sc-p-upd', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
    </Layout>
  );
};

export default SceneCommitDiagram;
