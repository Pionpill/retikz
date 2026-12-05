import {
  codeEntityContribution,
  createClassBlock,
  createObjectBlock,
  createInstanceBlock,
  createFunctionBlock,
  createTypeBlock,
} from '@retikz/standard/block';
import type { CodeEntityOptions, IRCodeEntity } from '@retikz/standard/block';
import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import type { InputChild, InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';
import { embed } from '@retikz/vanilla';

function createEntityAdapter<P>(kind: string, build: (props: P) => IRCodeEntity): InputEmbedAdapter<P> {
  return { kind, lower: props => ({ node: build(props), providerDependencies: codeEntityContribution }) };
}
export const objectBlockAdapter = createEntityAdapter('standard.objectBlock', createObjectBlock);
export const typeBlockAdapter = createEntityAdapter('standard.typeBlock', createTypeBlock);
export const classBlockAdapter = createEntityAdapter('standard.classBlock', createClassBlock);
export const instanceBlockAdapter = createEntityAdapter('standard.instanceBlock', createInstanceBlock);
export type FunctionBlockOptions = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  body?: string | Array<string | InputChild>;
};
export const functionBlockAdapter: InputEmbedAdapter<FunctionBlockOptions> = {
  kind: 'standard.functionBlock',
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
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        details: { type: 'functionBlock' },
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
export const objectBlock = (props: CodeEntityOptions<'objectBlock'>): InputEmbed<CodeEntityOptions<'objectBlock'>> =>
  embed({ adapter: objectBlockAdapter, props, id: props.id });
export const typeBlock = (props: CodeEntityOptions<'typeBlock'>): InputEmbed<CodeEntityOptions<'typeBlock'>> =>
  embed({ adapter: typeBlockAdapter, props, id: props.id });
export const classBlock = (props: CodeEntityOptions<'classBlock'>): InputEmbed<CodeEntityOptions<'classBlock'>> =>
  embed({ adapter: classBlockAdapter, props, id: props.id });
export const instanceBlock = (
  props: CodeEntityOptions<'instanceBlock'>,
): InputEmbed<CodeEntityOptions<'instanceBlock'>> => embed({ adapter: instanceBlockAdapter, props, id: props.id });
export const functionBlock = (props: FunctionBlockOptions): InputEmbed<FunctionBlockOptions> =>
  embed({ adapter: functionBlockAdapter, props, id: props.id });
