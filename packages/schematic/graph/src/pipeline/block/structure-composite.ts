import type { CompositeDefinition, CompositeCoreProviderKey, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { flexLayoutProvider } from '@retikz/layout';
import { surfaceProvider } from '@retikz/standard/presentation';
import type { output } from 'zod';

import { BlockHeaderSchema, BlockRowSchema, BlockSectionSchema } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import { entityProviderKey } from '../entity';
import { relationProviderKey } from '../relation';
import { compileBlockHeader, compileBlockRow, compileBlockSection } from './structure-compile';

/** Block Header 的独立 Core layout-aware composite definition */
export const blockHeaderDefinition: CompositeDefinition<
  output<typeof BlockHeaderSchema>,
  typeof GRAPH_NAMESPACE,
  typeof GraphType.BlockHeader
> = defineComposite<typeof GRAPH_NAMESPACE, typeof GraphType.BlockHeader, output<typeof BlockHeaderSchema>>({
  namespace: GRAPH_NAMESPACE,
  type: GraphType.BlockHeader,
  schema: BlockHeaderSchema,
  compile: compileBlockHeader,
});

/** Block Section 的独立 Core layout-aware composite definition */
export const blockSectionDefinition: CompositeDefinition<
  output<typeof BlockSectionSchema>,
  typeof GRAPH_NAMESPACE,
  typeof GraphType.BlockSection
> = defineComposite<typeof GRAPH_NAMESPACE, typeof GraphType.BlockSection, output<typeof BlockSectionSchema>>({
  namespace: GRAPH_NAMESPACE,
  type: GraphType.BlockSection,
  schema: BlockSectionSchema,
  compile: compileBlockSection,
});

/** Block Row 的独立 Core layout-aware composite definition */
export const blockRowDefinition: CompositeDefinition<
  output<typeof BlockRowSchema>,
  typeof GRAPH_NAMESPACE,
  typeof GraphType.BlockRow
> = defineComposite<typeof GRAPH_NAMESPACE, typeof GraphType.BlockRow, output<typeof BlockRowSchema>>({
  namespace: GRAPH_NAMESPACE,
  type: GraphType.BlockRow,
  schema: BlockRowSchema,
  compile: compileBlockRow,
});

const STRUCTURE_DEPENDENCIES = Object.freeze([
  entityProviderKey,
  relationProviderKey,
  flexLayoutProvider.key,
  surfaceProvider.key,
]);

/** Block Header Composite provider 的公开完整 key */
export const blockHeaderProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GraphType.BlockHeader,
});

/** Block Section Composite provider 的公开完整 key */
export const blockSectionProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GraphType.BlockSection,
});

/** Block Row Composite provider 的公开完整 key */
export const blockRowProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GraphType.BlockRow,
});

/** Block Header 的 Core Composite dependency provider */
export const blockHeaderProvider: CoreDependencyProvider = Object.freeze({
  key: blockHeaderProviderKey,
  dependencies: STRUCTURE_DEPENDENCIES,
  makeDefinition: () => blockHeaderDefinition,
});

/** Block Section 的 Core Composite dependency provider */
export const blockSectionProvider: CoreDependencyProvider = Object.freeze({
  key: blockSectionProviderKey,
  dependencies: STRUCTURE_DEPENDENCIES,
  makeDefinition: () => blockSectionDefinition,
});

/** Block Row 的 Core Composite dependency provider */
export const blockRowProvider: CoreDependencyProvider = Object.freeze({
  key: blockRowProviderKey,
  dependencies: STRUCTURE_DEPENDENCIES,
  makeDefinition: () => blockRowDefinition,
});
