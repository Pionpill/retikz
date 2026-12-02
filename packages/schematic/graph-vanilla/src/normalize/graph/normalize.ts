import type { IRChild } from '@retikz/core';
import type {
  IRBlock,
  IRBlockHeader,
  IRBlockRow,
  IRBlockSection,
  IRGraph,
  IRGraphEntity,
  IRGraphRelation,
  IRGroup,
} from '@retikz/graph';
import {
  createBlock,
  createBlockHeader,
  createBlockRow,
  createBlockSection,
  createEntity,
  createGraph,
  createGroup,
  createRelation,
} from '@retikz/graph';
import type { InputChild } from '@retikz/vanilla';
import { normalizePath, normalizeScene } from '@retikz/vanilla';

import { RetikzGraphVanillaError, RetikzGraphVanillaErrorCode } from '../../errors';
import type {
  InputBlock,
  InputBlockHeader,
  InputBlockRow,
  InputBlockSection,
  InputEntity,
  InputGraph,
  InputGraphChild,
  InputGroup,
  InputRelation,
  InputRelationEndpoint,
} from './types';

/**
 * 将 Entity authoring 输入组装为单个 Source record
 * @param input 带 type 判别字段的实体编写输入
 * @returns 新建的 Entity Source 记录；保留输入字段，不生成 id 或布局位置
 */
export const normalizeEntity = (input: InputEntity): IRGraphEntity => {
  const { type, ...entity } = input;
  void type;
  return createEntity(entity);
};

/** 将 Relation endpoint authoring 输入归一为完整 Core NodeTarget */
const normalizeRelationEndpoint = (endpoint: InputRelationEndpoint) =>
  typeof endpoint === 'string' ? { id: endpoint } : endpoint;

/**
 * 将 endpoint 与可选 Way sugar 归一为直接持有 route 的 Relation Source record
 * @param input 带 type 判别字段的关系编写输入
 * @returns 端点为完整 NodeTarget、way 转为 route 的 Relation Source 记录
 */
export const normalizeRelation = (input: InputRelation): IRGraphRelation => {
  const { type, way, source, target, ...relation } = input;
  void type;
  const endpointRelation = {
    ...relation,
    source: normalizeRelationEndpoint(source),
    target: normalizeRelationEndpoint(target),
  };
  if (way === undefined) return createRelation(endpointRelation);

  const route = normalizePath({ type: 'path', way }).children;
  const index = route.findIndex(step => 'label' in step);
  if (index >= 0)
    throw new RetikzGraphVanillaError({
      code: RetikzGraphVanillaErrorCode.RelationRouteInvalid,
      message: `Relation route[${index}].label is not supported; declare labels on the Relation.`,
      details: { label: `route[${index}].label` },
    });
  return createRelation({ ...endpointRelation, route });
};

/** 使用同一个 Graph 语义遍历，只在普通子项处交给调用方的宿主归一化入口 */
export const createGraphNormalizers = (external: (child: InputChild) => IRChild) => {
  /** 将 Graph-family semantic child 或普通 Vanilla child 组装为 Source child */
  const normalizeGraphChild = (child: InputGraphChild) => {
    if ('namespace' in child) return external(child);

    switch (child.type) {
      case 'graph':
        return normalizeGraph(child);
      case 'group':
        return normalizeGroup(child);
      case 'block':
        return normalizeBlock(child);
      case 'blockHeader':
        return normalizeBlockHeader(child);
      case 'blockSection':
        return normalizeBlockSection(child);
      case 'blockRow':
        return normalizeBlockRow(child);
      case 'entity':
        return normalizeEntity(child);
      case 'relation':
        return normalizeRelation(child);
      default:
        return external(child);
    }
  };

  /** 将 Block Header authoring 输入组装为独立 Source composite */
  const normalizeBlockHeader = (input: InputBlockHeader): IRBlockHeader => {
    const { type: _type, icon, trail, ...header } = input;
    void _type;

    return createBlockHeader({
      ...header,
      ...(icon === undefined ? {} : { icon: normalizeGraphChild(icon) }),
      ...(trail === undefined ? {} : { trail: normalizeGraphChild(trail) }),
    });
  };

  /** 将 Block Section authoring 输入组装为独立 Source composite */
  const normalizeBlockSection = (input: InputBlockSection): IRBlockSection => {
    const { type: _type, children, ...section } = input;
    void _type;

    return createBlockSection({
      ...section,
      ...(children === undefined ? {} : { children: children.map(normalizeGraphChild) }),
    });
  };

  /** 将 Block Row authoring 输入组装为独立 Source composite */
  const normalizeBlockRow = (input: InputBlockRow): IRBlockRow => {
    if (input.content !== undefined) {
      const { type: _type, content, children: _children, ...row } = input;
      void _type;
      void _children;

      return createBlockRow({ ...row, content });
    }

    const { type: _type, content: _content, children, ...row } = input;
    void _type;
    void _content;

    return createBlockRow({
      ...row,
      ...(children === undefined
        ? {}
        : {
            children: children.map(normalizeGraphChild),
          }),
    });
  };

  /** 将 Block 开放内容 authoring 输入组装为单个 Source composite */
  const normalizeBlock = (input: InputBlock): IRBlock => {
    const { type: _type, children, ...block } = input;
    void _type;

    return createBlock({
      ...block,
      ...(children === undefined ? {} : { children: children.map(normalizeGraphChild) }),
    });
  };

  /** 将 Group authoring 输入组装为单个 Source composite */
  const normalizeGroup = (input: InputGroup): IRGroup => {
    const { type: _type, children, ...group } = input;
    void _type;

    return createGroup({
      ...group,
      ...(children === undefined ? {} : { children: children.map(normalizeGraphChild) }),
    });
  };

  /** 将 collocated Graph authoring 输入组装为最小单 record Source root */
  const normalizeGraph = (input: InputGraph): IRGraph => {
    const { type: _type, children, ...graph } = input;
    void _type;

    return createGraph({
      ...graph,
      ...(children === undefined ? {} : { children: children.map(normalizeGraphChild) }),
    });
  };

  return {
    normalizeGraphChild,
    normalizeGraph,
    normalizeGroup,
    normalizeBlock,
    normalizeBlockHeader,
    normalizeBlockSection,
    normalizeBlockRow,
  };
};

/** 独立作者入口的普通子项由 Kernel Vanilla 归一 */
const standalone = createGraphNormalizers(child => {
  if ('namespace' in child) return child;
  // 独立 normalizer 复用 Kernel 的 child sugar；带运行时来源的输入必须由外层 Scene 消费
  const normalized = normalizeScene({ type: 'scene', children: [child] });
  if (normalized.authoringSites.some(site => site.authoring !== undefined) || normalized.contributions.length > 0) {
    throw new RetikzGraphVanillaError({
      code: RetikzGraphVanillaErrorCode.NormalizeSceneRequired,
      message: 'Graph child authoring requires an outer normalizeScene embed context.',
      details: { label: 'Graph child' },
    });
  }

  return normalized.ir.children[0];
});

/** 将 GraphChild 作者输入归一为 Graph Source */
export const normalizeGraphChild = standalone.normalizeGraphChild;
/** 将 Graph 作者输入归一为 Graph Source */
export const normalizeGraph = standalone.normalizeGraph;
/** 将 Group 作者输入归一为 Graph Source */
export const normalizeGroup = standalone.normalizeGroup;
/** 将 Block 作者输入归一为 Graph Source */
export const normalizeBlock = standalone.normalizeBlock;
/** 将 BlockHeader 作者输入归一为 Graph Source */
export const normalizeBlockHeader = standalone.normalizeBlockHeader;
/** 将 BlockSection 作者输入归一为 Graph Source */
export const normalizeBlockSection = standalone.normalizeBlockSection;
/** 将 BlockRow 作者输入归一为 Graph Source */
export const normalizeBlockRow = standalone.normalizeBlockRow;
