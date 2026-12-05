import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { pathCompileI18n } from './path-compile.i18n';

/** Path 编译与宿主协议 Block 流程图的语言 */
export type PathCompileProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 compilePath 的输入、bindPathTargets / emitDefinedPath 子块与输出 */
const PathCompile: FC<PathCompileProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathCompileI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={30} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={8}>
            <FlexLayoutItem>
              <TypeBlock
                id="pc-res"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="PathResolution"
                description={t.resDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'canon', type: 'CanonicalPath' },
                  { name: 'definition', type: 'AnyPathDefinition' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="pc-ctx"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="PathCompileContext"
                description={t.ctxDesc}
                sectionTitles={{ attributes: 'Attributes (part)', methods: 'Methods (part)' }}
                attributes={[
                  { name: 'targetResolver', type: 'PathTargetResolver' },
                  { name: 'boundaryStore', type: 'BoundaryStore' },
                ]}
                methods={['measureText(text, font) => TextMetrics', 'registerPaint(paint?) => PaintValue | undefined']}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="pc-prep"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="PreparedPathCompilation"
                description={t.prepDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'targets?', type: 'ReadonlyMap<string, Target>' },
                  { name: 'emit?', type: 'PathEmitOutput | null' },
                  { name: 'stroke?', type: 'PreparedStrokeCompilation' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-compile-path"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="compilePath"
                description={t.cpDesc}
                sectionFieldDirections={{ body: 'column' }}
                params={[
                  { id: 'pc-in', name: 'resolution', type: 'PathResolution' },
                  { id: 'pc-ctx-in', name: 'context', type: 'PathCompileContext' },
                  { id: 'pc-prep-in', name: 'prepared?', type: 'PreparedPathCompilation' },
                ]}
                body={[...t.cpBody]}
                returns="CompiledPath"
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="pc-out"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="CompiledPath"
                description={t.outDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'targets?', type: 'ReadonlyMap<string, Target>' },
                  { name: 'emit', type: 'PathEmitOutput | null' },
                  { name: 'stroke?', type: 'PreparedStrokeCompilation' },
                  { name: 'style', type: '{ shadow?: DropShadow }' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={10}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-bind"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="bindPathTargets"
                description={t.bindDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'input', type: 'resolution / ctx / targets?' }]}
                body={[...t.bindBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-host"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="emitDefinedPath"
                description={t.hostDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'input', type: 'bound / ctx / stroke?' }]}
                body={[...t.hostBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'pc-res', anchor: 'right' }, '-|-', { id: 'pc-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'pc-ctx', anchor: 'right' }, '-|-', { id: 'pc-ctx-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'pc-prep', anchor: 'right' }, '-|-', { id: 'pc-prep-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'pc-bind', anchor: 'out' }, '-|-', { id: 'fn-bind', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'pc-host', anchor: 'out' }, '-|-', { id: 'fn-host', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[
          { id: 'fn-compile-path', anchor: 'bottom' },
          { id: 'pc-out', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default PathCompile;
