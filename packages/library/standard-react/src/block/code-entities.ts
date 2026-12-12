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

/**
 * 函数结构块组件 `FunctionBlock` 的属性配置
 * @description 基于 `@retikz/standard/block` 的 `CodeEntityOptions<'functionBlock'>`，并扩展 `body` 字段以支持在逻辑区中直接嵌入 React 绘图元素
 */
export type FunctionBlockProps = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  /** 可选的函数逻辑区内容，支持纯文本、混合行项数组或分组子区，行项内可直接嵌入 React 绘图元素 */
  body?: FunctionBody<ReactElement>;
};

/**
 * 逻辑结构块组件 `LogicBlock` 的属性配置
 * @description 基于 `@retikz/standard/block` 的 `CodeEntityOptions<'logicBlock'>`，并扩展 `body` 字段以支持在逻辑区中直接嵌入 React 绘图元素
 */
export type LogicBlockProps = Omit<CodeEntityOptions<'logicBlock'>, 'body'> & {
  /** 可选的逻辑区内容，支持纯文本、混合行项数组或分组子区，行项内可直接嵌入 React 绘图元素 */
  body?: FunctionBody<ReactElement>;
};

/** 判断逻辑区条目是否为待收集的 React 绘图元素 */
const isBodyDrawing = (row: FunctionBodyItem<ReactElement>): row is ReactElement => isValidElement(row);

/**
 * 将逻辑区条目数组中的 React 绘图元素转换为核心场景子节点，纯文本与结构化键值字段保持原样
 * @param items 逻辑区条目数组
 * @param prefix 用于为嵌入式绘图生成稳定子标识的前缀
 * @returns 转换后可交由底层适配器消费的逻辑区条目数组
 */
const convertBodyItems = (
  items: ReadonlyArray<FunctionBodyItem<ReactElement>>,
  prefix: string,
): Array<FunctionBodyItem<InputChild>> =>
  items.flatMap<FunctionBodyItem<InputChild>>((row, index) =>
    isBodyDrawing(row) ? convertReactToInputScene(row, { embedIdPrefix: `${prefix}:${index}` }).children : [row],
  );

/**
 * 预处理 `FunctionBlock` 与 `LogicBlock` 的 `body` 属性，递归转换数组或分组子区中嵌入的 React 绘图元素
 * @description 当 `body` 省略或为纯字符串时直接原样透传
 * @param props 组件元素上声明的原始属性对象
 * @param context 当前嵌入节点的场景收集上下文
 * @returns 替换嵌入式 React 元素为标准场景子节点后的属性对象
 */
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

/**
 * 创建绑定到对应 `@retikz/standard-vanilla/block` 适配器的代码实体 React 嵌入组件
 * @template TProps 组件接受的 React 属性类型
 * @param displayName 组件在开发工具与诊断信息中的显示名称
 * @param adapter 负责将输入降级为标准库复合图元的 `InputEmbedAdapter`
 * @param createInputEmbedProps 可选的属性预处理钩子，用于转换嵌套的 React 绘图元素
 * @returns 已挂载嵌入元信息的 `StandardEmbeddableComponent`
 */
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

/**
 * 展示具体对象实例属性、当前值及可选方法与泛型参数的结构块组件
 * @description 对应 `@retikz/standard/block` 的 `objectBlock` 复合图元
 */
export const ObjectBlock: StandardEmbeddableComponent<CodeEntityOptions<'objectBlock'>> = createEntityComponent(
  StandardDisplayName.ObjectBlock,
  objectBlockAdapter,
);

/**
 * 展示类型声明的结构块组件，对应 `@retikz/standard/block` 的 `typeBlock` 复合图元
 * @description 支持通过 `definition` 展示类型表达式，或通过 `attributes` 与 `methods` 展示结构成员，两种形态互斥
 */
export const TypeBlock: StandardEmbeddableComponent<CodeEntityOptions<'typeBlock'>> = createEntityComponent(
  StandardDisplayName.TypeBlock,
  typeBlockAdapter,
);

/**
 * 展示类定义的结构块组件，对应 `@retikz/standard/block` 的 `classBlock` 复合图元
 * @description 支持泛型参数、实例与静态成员、访问修饰符以及构造函数重载
 */
export const ClassBlock: StandardEmbeddableComponent<CodeEntityOptions<'classBlock'>> = createEntityComponent(
  StandardDisplayName.ClassBlock,
  classBlockAdapter,
);

/**
 * 展示类实例运行时状态的结构块组件，对应 `@retikz/standard/block` 的 `instanceBlock` 复合图元
 * @description 支持呈现所属类名、实际属性值、构造调用记录及成员方法
 */
export const InstanceBlock: StandardEmbeddableComponent<CodeEntityOptions<'instanceBlock'>> = createEntityComponent(
  StandardDisplayName.InstanceBlock,
  instanceBlockAdapter,
);

/**
 * 展示分发包结构的结构块组件，对应 `@retikz/standard/block` 的 `packageBlock` 复合图元
 * @description 支持呈现上游依赖、子路径入口、内部子模块以及包级公开导出
 */
export const PackageBlock: StandardEmbeddableComponent<CodeEntityOptions<'packageBlock'>> = createEntityComponent(
  StandardDisplayName.PackageBlock,
  packageBlockAdapter,
);

/**
 * 展示模块或目录结构的结构块组件，对应 `@retikz/standard/block` 的 `moduleBlock` 复合图元
 * @description 支持呈现外部导入、嵌套子模块、公开导出以及内部实现成员
 */
export const ModuleBlock: StandardEmbeddableComponent<CodeEntityOptions<'moduleBlock'>> = createEntityComponent(
  StandardDisplayName.ModuleBlock,
  moduleBlockAdapter,
);

/**
 * 展示函数签名与逻辑区的结构块组件，对应 `@retikz/standard/block` 的 `functionBlock` 复合图元
 * @description 支持呈现泛型参数、形参列表、返回值与 `body` 逻辑区；`body` 可为纯文本、混合行项数组或分组子区，并允许直接嵌入 React 绘图元素
 */
export const FunctionBlock: StandardEmbeddableComponent<FunctionBlockProps> = createEntityComponent(
  StandardDisplayName.FunctionBlock,
  functionBlockAdapter as unknown as InputEmbedAdapter<FunctionBlockProps>,
  createBodyEmbedProps,
);

/**
 * 展示独立逻辑规则、处理阶段或状态流转的结构块组件，对应 `@retikz/standard/block` 的 `logicBlock` 复合图元
 * @description 通过 `body` 组织纯文本、结构化键值字段、分组子区或直接嵌入的 React 绘图元素
 */
export const LogicBlock: StandardEmbeddableComponent<LogicBlockProps> = createEntityComponent(
  StandardDisplayName.LogicBlock,
  logicBlockAdapter as unknown as InputEmbedAdapter<LogicBlockProps>,
  createBodyEmbedProps,
);
