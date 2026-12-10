import { convertReactToInputScene } from '@retikz/react';
import type { ReactInputEmbedContext } from '@retikz/react';
import {
  classBlockAdapter,
  functionBlockAdapter,
  logicBlockAdapter,
  moduleBlockAdapter,
  objectBlockAdapter,
  packageBlockAdapter,
  typeBlockAdapter,
  instanceBlockAdapter,
} from '@retikz/standard-vanilla/block';
import type { CodeEntityOptions, FunctionBody, FunctionBodyItem } from '@retikz/standard/block';
import type { InputChild, InputEmbedAdapter } from '@retikz/vanilla';
import type { ReactElement } from 'react';
import { isValidElement } from 'react';

import type { StandardEmbeddableComponent } from '../embeddable-component';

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
export const PackageBlock: StandardEmbeddableComponent<CodeEntityOptions<'packageBlock'>> = component(
  'PackageBlock',
  packageBlockAdapter,
);
export const ModuleBlock: StandardEmbeddableComponent<CodeEntityOptions<'moduleBlock'>> = component(
  'ModuleBlock',
  moduleBlockAdapter,
);
export type FunctionBlockProps = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  body?: FunctionBody<ReactElement>;
};
export type LogicBlockProps = Omit<CodeEntityOptions<'logicBlock'>, 'body'> & {
  body?: FunctionBody<ReactElement>;
};
const isBodyDrawing = (row: FunctionBodyItem<ReactElement>): row is ReactElement => isValidElement(row);
const convertBodyItems = (
  items: ReadonlyArray<FunctionBodyItem<ReactElement>>,
  prefix: string,
): Array<FunctionBodyItem<InputChild>> =>
  items.flatMap<FunctionBodyItem<InputChild>>((row, i) =>
    isBodyDrawing(row) ? convertReactToInputScene(row, { embedIdPrefix: `${prefix}:${i}` }).children : [row],
  );
const createBodyEmbedProps = (props: unknown, context: ReactInputEmbedContext) => {
  const { body, ...rest } = props as { body?: FunctionBody<ReactElement> };
  if (body === undefined || typeof body === 'string') return props;
  if (Array.isArray(body)) return { ...rest, body: convertBodyItems(body, `${context.id}:body`) };
  return {
    ...rest,
    body: {
      sections: body.sections.map((section, sectionIndex) => ({
        ...section,
        items: convertBodyItems(section.items, `${context.id}:body:${sectionIndex}`),
      })),
    },
  };
};
export const FunctionBlock: StandardEmbeddableComponent<FunctionBlockProps> = Object.assign(() => null, {
  displayName: 'FunctionBlock',
  isTier2Embeddable: true as const,
  inputEmbedAdapter: functionBlockAdapter,
  createInputEmbedProps: createBodyEmbedProps,
});
export const LogicBlock: StandardEmbeddableComponent<LogicBlockProps> = Object.assign(() => null, {
  displayName: 'LogicBlock',
  isTier2Embeddable: true as const,
  inputEmbedAdapter: logicBlockAdapter,
  createInputEmbedProps: createBodyEmbedProps,
});
