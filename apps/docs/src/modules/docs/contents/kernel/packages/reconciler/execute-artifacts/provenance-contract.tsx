import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { provenanceContractI18n } from './provenance-contract.i18n';

/** 产物快照与来源拓扑契约 Block 图的语言 */
export type ProvenanceContractProps = { lang?: Lang };

/** 用 TypeBlock、ClassBlock 与 FunctionBlock 展示快照、来源追踪器与拓扑解析的契约关系 */
const ProvenanceContract: FC<ProvenanceContractProps> = props => {
  const { lang = 'zh' } = props;
  const t = provenanceContractI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <TypeBlock
            id="pc-snap"
            size={{ x: { kind: 'fixed', value: 250 } }}
            name="SceneCompilationSnapshot"
            description={t.snapDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'result.scene', type: 'Scene' },
              { name: 'result.artifacts', type: 'CompositeArtifact[]' },
              { name: 'diagnostics', type: 'CompileWarning[]' },
              { id: 'pc-f-prov', name: 'provenance?', type: 'CompileSceneProvenance' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <ClassBlock
            id="pc-tracker"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="CompileProvenanceTracker"
            description={t.trackerDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'ownerMap', type: 'Map<CompileOwnerKey, Owner>' },
              { name: 'ordinalMap', type: 'Map<CompileOwnerKey, Map<string, number>>' },
              { name: 'primitiveRecordMap', type: 'WeakMap<ScenePrimitive, Record>' },
            ]}
            methods={[
              { name: 'recordPrimitives', params: ['prims', 'owner', 'role'], returns: 'void' },
              { name: 'importProvenance', params: ['snap', 'prims', 'parent'], returns: 'void' },
              { id: 'pc-m-cap', name: 'captureScene', params: ['prims'], returns: 'CompileSceneProvenance' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FunctionBlock
            id="pc-topo"
            size={{ x: { kind: 'fixed', value: 272 } }}
            name="resolveSceneTopology"
            description={t.topoDesc}
            sectionFieldDirections={{ params: 'column', body: 'column' }}
            params={[
              { id: 'pc-p-prov', name: 'provenance', type: 'CompileSceneProvenance' },
              { name: 'revision', type: 'number' },
            ]}
            body={[...t.topoBody]}
            returns="{ root, topology: SceneOccurrence[] }"
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'pc-m-cap', anchor: 'in' }, '-|-', { id: 'pc-f-prov', anchor: 'out' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'pc-m-cap', anchor: 'out' }, '-|-', { id: 'pc-p-prov', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
    </Layout>
  );
};

export default ProvenanceContract;
