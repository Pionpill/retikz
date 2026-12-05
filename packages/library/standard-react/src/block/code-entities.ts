import { convertReactToInputScene } from '@retikz/react';
import {
  classBlockAdapter,
  functionBlockAdapter,
  objectBlockAdapter,
  typeBlockAdapter,
  instanceBlockAdapter,
} from '@retikz/standard-vanilla/block';
import type { CodeEntityOptions } from '@retikz/standard/block';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import type { ReactElement } from 'react';

import type { StandardEmbeddableComponent } from '../shared';

function component<P>(displayName: string, adapter: InputEmbedAdapter<P>): StandardEmbeddableComponent<P> {
  return Object.assign(() => null, { displayName, isTier2Embeddable: true as const, inputEmbedAdapter: adapter });
}
export const ObjectBlock: StandardEmbeddableComponent<CodeEntityOptions<'objectBlock'>> = component(
  'ObjectBlock',
  objectBlockAdapter,
);
export const TypeBlock: StandardEmbeddableComponent<CodeEntityOptions<'typeBlock'>> = component(
  'TypeBlock',
  typeBlockAdapter,
);
export const ClassBlock: StandardEmbeddableComponent<CodeEntityOptions<'classBlock'>> = component(
  'ClassBlock',
  classBlockAdapter,
);
export const InstanceBlock: StandardEmbeddableComponent<CodeEntityOptions<'instanceBlock'>> = component(
  'InstanceBlock',
  instanceBlockAdapter,
);
export type FunctionBlockProps = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  body?: string | Array<string | ReactElement>;
};
export const FunctionBlock: StandardEmbeddableComponent<FunctionBlockProps> = Object.assign(() => null, {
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
