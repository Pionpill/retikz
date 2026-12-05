import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import { BuiltinRelationRole } from '@retikz/graph';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import {
  LogicFigureEntityKind,
  LogicFigureRelationKind,
  logicFigureGraphProps,
  logicFigureRelationKinds,
} from '@/modules/docs/components/logic-figure';

import { pathResolveFlowI18n } from './path-resolve-flow.i18n';

/** resolvePath 概念流程图的语言 */
export type PathResolveFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 resolvePath 四步概念主链、各步外部来源依赖与核心步骤 */
const PathResolveFlow: FC<PathResolveFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathResolveFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="path-resolve-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowLayout
          id="col-policy"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-theme']}
        >
          <FlowEntities
            items={[
              { id: 'src-theme', role: 'activity', text: lines(t.srcTheme), kind: LogicFigureEntityKind.Secondary },
              {
                id: 'style-policy',
                role: 'activity',
                text: lines(t.stylePolicy),
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-def"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-path-reg']}
        >
          <FlowEntities
            items={[
              {
                id: 'src-path-reg',
                role: 'activity',
                text: lines(t.srcPathReg),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'bind-def', role: 'activity', text: lines(t.bindDef), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-canon"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-paint']}
        >
          <FlowEntities
            items={[
              { id: 'src-paint', role: 'activity', text: lines(t.srcPaint), kind: LogicFigureEntityKind.Secondary },
              { id: 'canon-paint', role: 'activity', text: lines(t.canonPaint) },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-decor"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-decor-reg']}
        >
          <FlowEntities
            items={[
              {
                id: 'src-decor-reg',
                role: 'activity',
                text: lines(t.srcDecorReg),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'bind-decor', role: 'activity', text: lines(t.bindDecor), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'src-theme', side: 'bottom' },
            target: { id: 'style-policy', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-path-reg', side: 'bottom' },
            target: { id: 'bind-def', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-paint', side: 'bottom' },
            target: { id: 'canon-paint', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-decor-reg', side: 'bottom' },
            target: { id: 'bind-decor', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'style-policy', target: 'bind-def' },
          { source: 'bind-def', target: 'canon-paint' },
          { source: 'canon-paint', target: 'bind-decor' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathResolveFlow;
