import type { CodeEntityOptions } from '@retikz/graph';
import {
  classBlockAdapter,
  functionBlockAdapter,
  objectBlockAdapter,
  typeBlockAdapter,
  instanceBlockAdapter,
} from '@retikz/graph-vanilla';
import { convertReactToInputScene } from '@retikz/react';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import type { ReactElement } from 'react';

import type { GraphEmbeddableComponent } from './shared';

function component<P>(displayName: string, adapter: InputEmbedAdapter<P>): GraphEmbeddableComponent<P> {
  return Object.assign(() => null, { displayName, isTier2Embeddable: true as const, inputEmbedAdapter: adapter });
}
export const ObjectBlock = component('ObjectBlock', objectBlockAdapter);
export const TypeBlock = component('TypeBlock', typeBlockAdapter);
export const ClassBlock = component('ClassBlock', classBlockAdapter);
export const InstanceBlock = component('InstanceBlock', instanceBlockAdapter);
export type FunctionBlockProps = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  body?: string | Array<string | ReactElement>;
};
export const FunctionBlock: GraphEmbeddableComponent<FunctionBlockProps> = Object.assign(() => null, {
  displayName: 'FunctionBlock',
  isTier2Embeddable: true as const,
  inputEmbedAdapter: functionBlockAdapter,
});
FunctionBlock.createInputEmbedProps = (props, context) => {
  const { body, ...rest } = props as FunctionBlockProps;
  if (!Array.isArray(body)) return props;
  return {
    ...rest,
    body: body.flatMap<string | ReturnType<typeof convertReactToInputScene>['children'][number]>((row, i) =>
      typeof row === 'string'
        ? [row]
        : convertReactToInputScene(row, { embedIdPrefix: `${context.id}:body:${i}` }).children,
    ),
  };
};
