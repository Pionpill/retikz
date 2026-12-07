import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { compileSceneI18n } from './compile-scene.i18n';

/** 全量编译主入口 Block 契约图的语言 */
export type CompileSceneProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 compileScene、CompileElementExecutor 与 finalizeSceneCompilation 契约 */
const CompileScene: FC<CompileSceneProps> = props => {
  const { lang = 'zh' } = props;
  const t = compileSceneI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={30} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="cs-ir"
                size={{ x: { kind: 'fixed', value: 250 } }}
                name="IRScene"
                description={t.irDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'children', type: 'IRChild[]' },
                  { name: 'viewBox?', type: 'IRViewBox' },
                  { name: 'animations?', type: 'IRAnimationTrack[]' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="cs-rt"
                size={{ x: { kind: 'fixed', value: 250 } }}
                name="CompileRuntime"
                description={t.rtDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'context', type: 'CompileContext' },
                  { name: 'state', type: 'CompileState' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16}>
            <FlexLayoutItem>
              <FunctionBlock
                id="cs-fn"
                size={{ x: { kind: 'fixed', value: 290 } }}
                name="compileScene"
                description={t.fnDesc}
                sectionFieldDirections={{ body: 'column' }}
                params={[
                  { id: 'cs-p-ir', name: 'root', type: 'IRScene' },
                  { id: 'cs-p-rt', name: 'runtime', type: 'CompileRuntime' },
                ]}
                body={[...t.fnBody]}
                returns="SceneCompilationSnapshot"
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="cs-out"
                size={{ x: { kind: 'fixed', value: 290 } }}
                name="SceneCompilationSnapshot"
                description={t.outDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'result', type: '{ scene, artifacts }' },
                  { name: 'diagnostics', type: 'CompileWarning[]' },
                  { name: 'provenance?', type: 'CompileSceneProvenance' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <FunctionBlock
                id="cs-sub-exec"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="CompileElementExecutor"
                description={t.execDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'input', type: 'children / runtime' }]}
                body={[...t.execBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="cs-sub-fin"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="finalizeSceneCompilation"
                description={t.finDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'input', type: 'root / runtime / subtree' }]}
                body={[...t.finBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'cs-ir', anchor: 'right' }, '-|-', { id: 'cs-p-ir', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cs-rt', anchor: 'right' }, '-|-', { id: 'cs-p-rt', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[
          { id: 'cs-fn', anchor: 'bottom' },
          { id: 'cs-out', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cs-exec', anchor: 'out' }, '-|-', { id: 'cs-sub-exec', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'cs-fin', anchor: 'out' }, '-|-', { id: 'cs-sub-fin', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
    </Layout>
  );
};

export default CompileScene;
