import { convertReactToInputScene } from '@retikz/react';
import type { ReactInputEmbedContext } from '@retikz/react';
import {
  classBlockAdapter,
  functionBlockAdapter,
  instanceBlockAdapter,
  logicBlockAdapter,
  moduleBlockAdapter,
  objectBlockAdapter,
  packageBlockAdapter,
  typeBlockAdapter,
} from '@retikz/standard-vanilla/block';
import type { CodeEntityOptions, FunctionBody, FunctionBodyItem } from '@retikz/standard/block';
import type { InputChild, InputEmbedAdapter } from '@retikz/vanilla';
import { isValidElement } from 'react';
import type { FC, ReactElement } from 'react';

import { StandardDisplayName } from '../display-name';
import type { StandardEmbeddableComponent } from '../embeddable-component';

/** FunctionBlock 的 React 作者输入，允许在逻辑区内嵌入 React 子图 */
export type FunctionBlockProps = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  body?: FunctionBody<ReactElement>;
};

/** LogicBlock 的 React 作者输入，允许在逻辑区内嵌入 React 子图 */
export type LogicBlockProps = Omit<CodeEntityOptions<'logicBlock'>, 'body'> & {
  body?: FunctionBody<ReactElement>;
};

const isBodyDrawing = (row: FunctionBodyItem<ReactElement>): row is ReactElement => isValidElement(row);

const convertBodyItems = (
  items: ReadonlyArray<FunctionBodyItem<ReactElement>>,
  prefix: string,
): Array<FunctionBodyItem<InputChild>> =>
  items.flatMap<FunctionBodyItem<InputChild>>((row, index) =>
    isBodyDrawing(row) ? convertReactToInputScene(row, { embedIdPrefix: `${prefix}:${index}` }).children : [row],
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

const createEntityComponent = <TProps>(
  displayName: string,
  adapter: InputEmbedAdapter<TProps>,
  createInputEmbedProps?: StandardEmbeddableComponent<TProps>['createInputEmbedProps'],
): StandardEmbeddableComponent<TProps> => {
  const Component: FC<TProps> = () => null;
  const embeddable = Component as StandardEmbeddableComponent<TProps>;
  embeddable.displayName = displayName;
  embeddable.isTier2Embeddable = true;
  embeddable.inputEmbedAdapter = adapter;
  if (createInputEmbedProps !== undefined) embeddable.createInputEmbedProps = createInputEmbedProps;

  return embeddable;
};

/** 展示具体对象属性与方法的 React 块组件 */
export const ObjectBlock: StandardEmbeddableComponent<CodeEntityOptions<'objectBlock'>> = createEntityComponent(
  StandardDisplayName.ObjectBlock,
  objectBlockAdapter,
);

/** 展示类型定义与结构成员的 React 块组件 */
export const TypeBlock: StandardEmbeddableComponent<CodeEntityOptions<'typeBlock'>> = createEntityComponent(
  StandardDisplayName.TypeBlock,
  typeBlockAdapter,
);

/** 展示类声明、可见性成员与构造函数的 React 块组件 */
export const ClassBlock: StandardEmbeddableComponent<CodeEntityOptions<'classBlock'>> = createEntityComponent(
  StandardDisplayName.ClassBlock,
  classBlockAdapter,
);

/** 展示类实例状态与构造信息的 React 块组件 */
export const InstanceBlock: StandardEmbeddableComponent<CodeEntityOptions<'instanceBlock'>> = createEntityComponent(
  StandardDisplayName.InstanceBlock,
  instanceBlockAdapter,
);

/** 展示分发包依赖、入口与导出的 React 块组件 */
export const PackageBlock: StandardEmbeddableComponent<CodeEntityOptions<'packageBlock'>> = createEntityComponent(
  StandardDisplayName.PackageBlock,
  packageBlockAdapter,
);

/** 展示模块导入、子模块、导出与内部成员的 React 块组件 */
export const ModuleBlock: StandardEmbeddableComponent<CodeEntityOptions<'moduleBlock'>> = createEntityComponent(
  StandardDisplayName.ModuleBlock,
  moduleBlockAdapter,
);

/** 展示函数参数、返回值与逻辑区的 React 块组件 */
export const FunctionBlock: StandardEmbeddableComponent<FunctionBlockProps> = createEntityComponent(
  StandardDisplayName.FunctionBlock,
  functionBlockAdapter as unknown as InputEmbedAdapter<FunctionBlockProps>,
  createBodyEmbedProps,
);

/** 展示独立逻辑规则与状态流转的 React 块组件 */
export const LogicBlock: StandardEmbeddableComponent<LogicBlockProps> = createEntityComponent(
  StandardDisplayName.LogicBlock,
  logicBlockAdapter as unknown as InputEmbedAdapter<LogicBlockProps>,
  createBodyEmbedProps,
);
