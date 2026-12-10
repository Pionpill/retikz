import type { Section } from './types';

/** Library 能力包的文档导航 */
export const librarySection: Array<Section> = [
  {
    id: 'extension',
    label: 'library.extension',
    navigationDescription: 'library.extensionNavigationDescription',
    document: true,
    pages: [
      { id: 'introduction', label: 'common.introduction', difficulty: 'beginner' },
      { id: 'get-start', label: 'common.getStart', difficulty: 'beginner' },
      {
        id: 'changelog',
        label: 'common.changelog',
        children: [{ id: 'v0-1', label: 'library.changelogV01' }],
        meta: { pageType: 'release', audience: 'user', capability: 'extension.release', sourceOfTruth: 'changelog' },
      },
      {
        id: 'shape',
        label: 'library.extensionShape',
        difficulty: 'beginner',
        meta: {
          pageType: 'guide',
          audience: 'user',
          capability: 'extension.shape',
          sourceOfTruth: 'runtime',
        },
        sidebarGroup: 'library.extensionBasicGroup',
      },
      {
        id: 'boundary',
        label: 'library.extensionBoundary',
        difficulty: 'beginner',
        meta: {
          pageType: 'guide',
          audience: 'user',
          capability: 'extension.boundary',
          sourceOfTruth: 'runtime',
        },
        sidebarGroup: 'library.extensionBasicGroup',
      },
      {
        id: 'arrow',
        label: 'library.extensionArrow',
        difficulty: 'beginner',
        meta: {
          pageType: 'guide',
          audience: 'user',
          capability: 'extension.arrow',
          sourceOfTruth: 'runtime',
        },
        sidebarGroup: 'library.extensionBasicGroup',
      },
      {
        id: 'mark',
        label: 'library.extensionMark',
        difficulty: 'beginner',
        meta: {
          pageType: 'guide',
          audience: 'user',
          capability: 'extension.mark',
          sourceOfTruth: 'runtime',
        },
        sidebarGroup: 'library.extensionBasicGroup',
      },
      {
        id: 'clip',
        label: 'library.extensionClip',
        difficulty: 'beginner',
        meta: {
          pageType: 'guide',
          audience: 'user',
          capability: 'extension.clip',
          sourceOfTruth: 'runtime',
        },
        sidebarGroup: 'library.extensionBasicGroup',
      },
      {
        id: 'ribbon',
        label: 'library.extensionRibbon',
        sidebarGroup: 'library.extensionPathGroup',
        meta: {
          pageType: 'group',
          audience: 'user',
          capability: 'extension.ribbon',
          sourceOfTruth: 'docs',
        },
        children: [
          { id: 'usage', label: 'common.basicUsage', difficulty: 'beginner' },
          { id: 'extended', label: 'common.extendedUsage', difficulty: 'beginner' },
          {
            id: 'custom',
            label: 'common.customUsage',
            difficulty: 'advanced',
            meta: {
              pageType: 'extension',
              audience: 'extension-author',
              capability: 'extension.ribbon',
              sourceOfTruth: 'runtime',
            },
          },
          { id: 'mechanism', label: 'common.implementation', difficulty: 'internals' },
          {
            id: 'reference',
            label: 'common.apiReference',
            meta: { pageType: 'reference', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'pattern',
        label: 'library.extensionPattern',
        difficulty: 'beginner',
        sidebarGroup: 'library.extensionVisualGroup',
        meta: {
          pageType: 'guide',
          audience: 'user',
          capability: 'extension.pattern',
          sourceOfTruth: 'runtime',
        },
      },
      {
        id: 'animation',
        label: 'library.extensionAnimation',
        difficulty: 'beginner',
        sidebarGroup: 'library.extensionVisualGroup',
        meta: { pageType: 'guide', audience: 'user', sourceOfTruth: 'runtime' },
      },
    ],
  },
  {
    id: 'standard',
    label: 'library.standard',
    navigationDescription: 'library.standardNavigationDescription',
    document: true,
    pages: [
      {
        id: 'introduction',
        label: 'common.introduction',
        difficulty: 'beginner',
      },
      {
        id: 'get-start',
        label: 'common.getStart',
        difficulty: 'beginner',
      },
      {
        id: 'changelog',
        label: 'common.changelog',
        children: [
          {
            id: 'v0-1',
            label: 'library.changelogV01',
          },
        ],
        meta: {
          pageType: 'release',
          audience: 'user',
          capability: 'standard.release',
          sourceOfTruth: 'changelog',
        },
      },
      {
        id: 'shape',
        label: 'library.standardShapes',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'docs' },
        children: [
          {
            id: 'circle-ellipse',
            label: 'library.standardCircleEllipse',
            difficulty: 'beginner',
          },
          {
            id: 'rectangle',
            label: 'library.standardRectangle',
            difficulty: 'beginner',
          },
          {
            id: 'polygon',
            label: 'library.standardPolygon',
            difficulty: 'beginner',
          },
          {
            id: 'star',
            label: 'library.standardStar',
            difficulty: 'beginner',
          },
          {
            id: 'arc-sector',
            label: 'library.standardArcSector',
            difficulty: 'beginner',
          },
        ],
      },
      {
        id: 'block',
        label: 'library.standardBlocks',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'docs' },
        children: [
          { id: 'basic', label: 'library.standardBlockBasic', difficulty: 'beginner' },
          { id: 'object-type', label: 'library.standardBlockObjectType', difficulty: 'beginner' },
          { id: 'class-instance', label: 'library.standardBlockClassInstance', difficulty: 'beginner' },
          { id: 'function-logic', label: 'library.standardBlockFunctionLogic', difficulty: 'beginner' },
          { id: 'package-module', label: 'library.standardBlockPackageModule', difficulty: 'beginner' },
          {
            id: 'custom',
            label: 'common.customUsage',
            difficulty: 'advanced',
            meta: { pageType: 'extension', audience: 'extension-author', sourceOfTruth: 'runtime' },
          },
          {
            id: 'reference',
            label: 'common.apiReference',
            meta: { pageType: 'reference', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'collection',
        label: 'library.standardCollections',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'docs' },
        children: [
          { id: 'array', label: 'library.standardArray', difficulty: 'beginner' },
          { id: 'map', label: 'library.standardMap', difficulty: 'beginner' },
          { id: 'matrix', label: 'library.standardMatrix', difficulty: 'beginner' },
          { id: 'stack', label: 'library.standardStack', difficulty: 'beginner' },
          { id: 'queue', label: 'library.standardQueue', difficulty: 'beginner' },
          { id: 'chain', label: 'library.standardChain', difficulty: 'beginner' },
          { id: 'tree', label: 'library.standardTree', difficulty: 'beginner' },
          { id: 'mechanism', label: 'common.implementation', difficulty: 'internals' },
        ],
      },
      {
        id: 'presentation',
        label: 'library.standardPresentation',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'docs' },
        children: [
          {
            id: 'grid',
            label: 'library.standardGrid',
            difficulty: 'beginner',
          },
          {
            id: 'axes',
            label: 'library.standardAxes',
            difficulty: 'beginner',
          },
          {
            id: 'frame',
            label: 'library.standardFrame',
            difficulty: 'beginner',
          },
          {
            id: 'surface',
            label: 'library.standardSurface',
            difficulty: 'beginner',
          },
          {
            id: 'legend',
            label: 'library.standardLegend',
            difficulty: 'beginner',
          },
        ],
      },
    ],
  },
  {
    id: 'layout',
    label: 'library.layout',
    navigationDescription: 'library.layoutNavigationDescription',
    pages: [
      {
        id: 'introduction',
        label: 'common.introduction',
        difficulty: 'beginner',
      },
      {
        id: 'get-start',
        label: 'common.getStart',
        difficulty: 'beginner',
      },
      {
        id: 'design',
        label: 'common.designPhilosophy',
        difficulty: 'beginner',
        meta: { pageType: 'concept', audience: 'user', sourceOfTruth: 'runtime' },
      },
      {
        id: 'changelog',
        label: 'common.changelog',
        children: [
          {
            id: 'v0-1',
            label: 'library.changelogV01',
          },
        ],
        meta: {
          pageType: 'release',
          audience: 'user',
          capability: 'layout.release',
          sourceOfTruth: 'changelog',
        },
      },
      {
        id: 'flex-layout',
        label: 'library.flexLayout',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'docs' },
        children: [
          { id: 'usage', label: 'schematic.basicUsage', difficulty: 'beginner' },
          { id: 'extended', label: 'schematic.extensionUsage', difficulty: 'advanced' },
          { id: 'mechanism', label: 'common.implementation', difficulty: 'internals' },
          {
            id: 'reference',
            label: 'common.apiReference',
            meta: { pageType: 'reference', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'grid-layout',
        label: 'library.gridLayout',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'docs' },
        children: [
          { id: 'usage', label: 'schematic.basicUsage', difficulty: 'beginner' },
          { id: 'extended', label: 'schematic.extensionUsage', difficulty: 'advanced' },
          { id: 'mechanism', label: 'common.implementation', difficulty: 'internals' },
          {
            id: 'reference',
            label: 'common.apiReference',
            meta: { pageType: 'reference', audience: 'user', sourceOfTruth: 'runtime' },
          },
        ],
      },
      {
        id: 'overlay-layout',
        label: 'library.overlayLayout',
        sidebarGroup: 'common.components',
        meta: { pageType: 'group', audience: 'user', sourceOfTruth: 'docs' },
        children: [
          { id: 'usage', label: 'schematic.basicUsage', difficulty: 'beginner' },
          { id: 'extended', label: 'schematic.extensionUsage', difficulty: 'advanced' },
          { id: 'mechanism', label: 'common.implementation', difficulty: 'internals' },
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
