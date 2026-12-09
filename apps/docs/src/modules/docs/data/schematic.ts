import type { Section } from './types';
import { DocDifficulty } from './types';

/** Schematic 图式元素与后续图结构能力的文档导航 */
export const schematicSection: Array<Section> = [
  {
    id: 'graph',
    label: 'schematic.graph',
    navigationDescription: 'schematic.graphNavigationDescription',
    pages: [
      {
        id: 'introduction',
        label: 'common.introduction',
        difficulty: DocDifficulty.Beginner,
        meta: { pageType: 'entry', audience: 'user', sourceOfTruth: 'runtime' },
      },
      {
        id: 'get-start',
        label: 'common.getStart',
        difficulty: DocDifficulty.Beginner,
        meta: { pageType: 'entry', audience: 'user', sourceOfTruth: 'runtime' },
      },
      {
        id: 'design',
        label: 'common.designPhilosophy',
        difficulty: DocDifficulty.Beginner,
        meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
      },
      {
        id: 'changelog',
        label: 'common.changelog',
        children: [{ id: 'v0-1', label: 'schematic.changelogV01' }],
        meta: {
          pageType: 'release',
          audience: 'user',
          capability: 'graph.release',
          sourceOfTruth: 'changelog',
        },
      },
      {
        id: 'entity',
        label: 'schematic.entity',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'runtime' },
        children: [
          { id: 'usage', label: 'schematic.basicUsage', difficulty: DocDifficulty.Beginner },
          {
            id: 'custom',
            label: 'common.customUsage',
            difficulty: DocDifficulty.Advanced,
            meta: {
              pageType: 'extension',
              audience: 'extension-author',
              capability: 'graph.entity.registry',
              sourceOfTruth: 'runtime',
            },
          },
          {
            id: 'mechanism',
            label: 'common.implementation',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reference',
            label: 'common.apiReference',
            meta: { pageType: 'reference', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'relation',
        label: 'schematic.relation',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'runtime' },
        children: [
          { id: 'usage', label: 'schematic.basicUsage', difficulty: DocDifficulty.Beginner },
          {
            id: 'custom',
            label: 'common.customUsage',
            difficulty: DocDifficulty.Advanced,
            meta: {
              pageType: 'extension',
              audience: 'extension-author',
              capability: 'graph.relation.registry',
              sourceOfTruth: 'runtime',
            },
          },
          {
            id: 'mechanism',
            label: 'common.implementation',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reference',
            label: 'common.apiReference',
            meta: { pageType: 'reference', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'group',
        label: 'schematic.group',
        difficulty: DocDifficulty.Beginner,
        sidebarGroup: 'common.components',
      },
    ],
  },
  {
    id: 'diagram',
    label: 'schematic.diagram',
    navigationDescription: 'schematic.diagramNavigationDescription',
    pages: [
      {
        id: 'introduction',
        label: 'common.introduction',
        difficulty: DocDifficulty.Beginner,
        meta: { pageType: 'entry', audience: 'user', sourceOfTruth: 'runtime' },
      },
      {
        id: 'get-start',
        label: 'common.getStart',
        difficulty: DocDifficulty.Beginner,
        meta: { pageType: 'entry', audience: 'user', sourceOfTruth: 'runtime' },
      },
      {
        id: 'design',
        label: 'common.designPhilosophy',
        difficulty: DocDifficulty.Beginner,
        meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
      },
      {
        id: 'changelog',
        label: 'common.changelog',
        children: [{ id: 'v0-1', label: 'schematic.changelogV01' }],
        meta: {
          pageType: 'release',
          audience: 'user',
          capability: 'diagram.release',
          sourceOfTruth: 'changelog',
        },
      },
      {
        id: 'flow',
        label: 'schematic.flowDiagram',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'runtime' },
        children: [
          { id: 'usage', label: 'schematic.basicUsage', difficulty: DocDifficulty.Beginner },
          { id: 'extended', label: 'schematic.extensionUsage', difficulty: DocDifficulty.Beginner },
          {
            id: 'mechanism',
            label: 'common.implementation',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reference',
            label: 'common.apiReference',
            meta: { pageType: 'reference', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'branch',
        label: 'schematic.branchDiagram',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'runtime' },
        children: [
          { id: 'usage', label: 'schematic.basicUsage', difficulty: DocDifficulty.Beginner },
          { id: 'extended', label: 'schematic.extensionUsage', difficulty: DocDifficulty.Beginner },
          {
            id: 'mechanism',
            label: 'common.implementation',
            difficulty: DocDifficulty.Internals,
            meta: { pageType: 'architecture', audience: 'maintainer', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reference',
            label: 'common.apiReference',
            meta: { pageType: 'reference', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
    ],
  },
];
