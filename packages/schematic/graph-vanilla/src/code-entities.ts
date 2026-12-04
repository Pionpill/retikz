import {
  codeEntityContribution,
  createClassBlock,
  createObjectBlock,
  createInstanceBlock,
  createFunctionBlock,
  createTypeBlock,
} from '@retikz/graph';
import type { CodeEntityOptions, IRCodeEntity } from '@retikz/graph';
import type { InputChild, InputEmbedAdapter } from '@retikz/vanilla';

import { RetikzGraphVanillaError, RetikzGraphVanillaErrorCode } from './errors';
import { createGraphInputEmbed } from './input-embed';

function createEntityAdapter<P>(kind: string, build: (props: P) => IRCodeEntity): InputEmbedAdapter<P> {
  return { kind, lower: props => ({ node: build(props), providerDependencies: codeEntityContribution }) };
}
export const objectBlockAdapter = createEntityAdapter('graph.objectBlock', createObjectBlock);
export const typeBlockAdapter = createEntityAdapter('graph.typeBlock', createTypeBlock);
export const classBlockAdapter = createEntityAdapter('graph.classBlock', createClassBlock);
export const instanceBlockAdapter = createEntityAdapter('graph.instanceBlock', createInstanceBlock);
export type FunctionBlockOptions = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  body?: string | Array<string | InputChild>;
};
export const functionBlockAdapter: InputEmbedAdapter<FunctionBlockOptions> = {
  kind: 'graph.functionBlock',
  lower({ body, ...props }, context) {
    if (!Array.isArray(body))
      return {
        node: createFunctionBlock({ ...props, ...(body === undefined ? {} : { body }) }),
        providerDependencies: codeEntityContribution,
      };
    const indices: Array<number> = [];
    const drawings: Array<InputChild> = [];
    body.forEach((row, i) => {
      if (typeof row !== 'string') {
        drawings.push(row);
        indices.push(i);
      }
    });
    if (!context.normalizeChildren)
      throw new RetikzGraphVanillaError({
        code: RetikzGraphVanillaErrorCode.NormalizeSceneRequired,
        details: { label: 'FunctionBlock.body' },
        message: 'Function body drawings require a normalizeScene context.',
      });
    const nested = context.normalizeChildren(drawings);
    let cursor = 0;
    return {
      node: createFunctionBlock({
        ...props,
        body: body.map(row => (typeof row === 'string' ? row : nested.children[cursor++])),
      }),
      providerDependencies: {
        roots: [...codeEntityContribution.roots, ...nested.providerDependencies.roots],
        providers: [...codeEntityContribution.providers, ...nested.providerDependencies.providers],
      },
      runtimeInputs: nested.runtimeInputs?.map(({ path, input }) => ({
        input,
        path: ['body', indices[Number(path[0])], ...path.slice(1)],
      })),
      authoringSites: nested.authoringSites,
    };
  },
};
function builder<P extends { id?: string }>(adapter: InputEmbedAdapter<P>) {
  return (props: P) => createGraphInputEmbed(adapter, props, props.id);
}
export const objectBlock = builder(objectBlockAdapter);
export const typeBlock = builder(typeBlockAdapter);
export const classBlock = builder(classBlockAdapter);
export const instanceBlock = builder(instanceBlockAdapter);
export const functionBlock = builder(functionBlockAdapter);
