import type { BranchDiagramOptions } from '@retikz/diagram-vanilla/branch';
import { branchDiagramInputEmbedAdapter } from '@retikz/diagram-vanilla/branch';
import type { ReactInputEmbedContext } from '@retikz/react';
import { Layout } from '@retikz/react';
import type { AnyInputEmbedAdapter } from '@retikz/vanilla';
import type { FC } from 'react';
import { useId, useMemo } from 'react';

import { DiagramDisplayName } from '../display-name';
import type { BranchDiagramProps } from './authoring';
import { branchDiagramLayoutHostPropsOf, collectBranchDiagramInput, createBranchDiagramInput } from './authoring';

export type { BranchDiagramLayoutHostProps, BranchDiagramProps } from './authoring';

type BranchEmbeddableComponent<TProps> = FC<TProps> & {
  isTier2Embeddable: true;
  inputEmbedAdapter: AnyInputEmbedAdapter;
  createInputEmbedProps: (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => unknown;
};

type BranchRuntimeEmbedProps = Readonly<{
  /** 只作为 React embed occurrence identity，不写入 Source */
  id: string;
  input: BranchDiagramOptions;
}>;

/** standalone BranchDiagram 内部复用的私有 Branch embed marker */
const BranchRuntimeEmbed = (() => null) as unknown as BranchEmbeddableComponent<BranchRuntimeEmbedProps>;

BranchRuntimeEmbed.displayName = DiagramDisplayName.BranchRuntimeEmbed;
BranchRuntimeEmbed.isTier2Embeddable = true;
BranchRuntimeEmbed.inputEmbedAdapter = branchDiagramInputEmbedAdapter;
BranchRuntimeEmbed.createInputEmbedProps = props => (props as BranchRuntimeEmbedProps).input;

const BranchDiagramComponent: FC<BranchDiagramProps> = props => {
  const generatedId = useId();
  const input = useMemo(() => collectBranchDiagramInput(props, false), [props]);
  const {
    nodeDistance,
    fontSize,
    lowerTex,
    shapes,
    boundaries,
    clips,
    arrows,
    patterns,
    paths,
    composites,
    themeDefinitions,
    ...hostProps
  } = branchDiagramLayoutHostPropsOf(props);

  return (
    <Layout
      {...hostProps}
      compile={{
        nodeDistance,
        fontSize,
        lowerTex,
        shapes,
        boundaries,
        clips,
        arrows,
        patterns,
        paths,
        composites,
        themeDefinitions,
      }}
    >
      <BranchRuntimeEmbed id={input.id ?? generatedId} input={input} />
    </Layout>
  );
};

/** 将 BranchDiagram Source root 接入 React 编写与 Layout 宿主 */
export const BranchDiagram = BranchDiagramComponent as BranchEmbeddableComponent<BranchDiagramProps>;

BranchDiagram.displayName = DiagramDisplayName.BranchDiagram;
BranchDiagram.isTier2Embeddable = true;
BranchDiagram.inputEmbedAdapter = branchDiagramInputEmbedAdapter;
BranchDiagram.createInputEmbedProps = createBranchDiagramInput;
