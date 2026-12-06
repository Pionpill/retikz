import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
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

import { themeInjectionI18n } from './theme-injection.i18n';

/** Theme 注入机制流程图的显示语言 */
export type ThemeInjectionProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 CanonicalTheme 从根入口解析、进入执行帧并在 Scope 局部派生后被叶子消费的链路 */
const ThemeInjection: FC<ThemeInjectionProps> = props => {
  const { lang = 'zh' } = props;
  const t = themeInjectionI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="theme-injection" kind="linear" direction="right" gap={20} align="center">
        <FlowLayout
          id="root-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['root-inputs']}
        >
          <FlowEntities items={[{ id: 'root-resolve', role: 'activity', text: lines(t.rootResolve) }]} />
          <FlowEntities
            items={[
              {
                id: 'root-inputs',
                role: 'activity',
                text: lines(t.rootInputs),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'exec-ctx',
              role: 'activity',
              text: lines(t.execCtx),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout
          id="scope-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['scope-inputs']}
        >
          <FlowGroup
            id="scope-group"
            caption={{
              side: 'top',
              title: { text: t.scopeGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="scope-branches" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'scope-reuse',
                    role: 'activity',
                    text: lines(t.scopeReuse),
                    kind: LogicFigureEntityKind.Secondary,
                  },
                  {
                    id: 'scope-derive',
                    role: 'activity',
                    text: lines(t.scopeDerive),
                    kind: LogicFigureEntityKind.Important,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowEntities
            items={[
              {
                id: 'scope-inputs',
                role: 'activity',
                text: lines(t.scopeInputs),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'consume', role: 'activity', text: lines(t.consume) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'root-resolve', target: 'exec-ctx' },
          { source: 'exec-ctx', target: 'scope-group' },
          { source: 'scope-group', target: 'consume' },
          {
            source: 'root-inputs',
            target: 'root-resolve',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'scope-inputs',
            target: 'scope-group',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ThemeInjection;
