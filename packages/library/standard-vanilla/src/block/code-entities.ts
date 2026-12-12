import {
  codeEntityContribution,
  createClassBlock,
  createFunctionBlock,
  createInstanceBlock,
  createLogicBlock,
  createModuleBlock,
  createObjectBlock,
  createPackageBlock,
  createTypeBlock,
} from '@retikz/standard/block';
import type {
  CodeEntityOptions,
  FunctionBody,
  FunctionBodyField,
  FunctionBodyItem,
  IRCodeEntity,
} from '@retikz/standard/block';
import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputChild, InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

/**
 * `functionBlock` 的 Vanilla 创建选项，沿用函数结构块的全部配置并扩展逻辑区以支持嵌入 Vanilla 子图元
 * @description 传入的 `body` 可为纯文本、混合行项数组或按子分区组织的结构，其中嵌入的 Vanilla 子图元会在场景归一化阶段转换为 Core IR
 */
export type FunctionBlockOptions = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  /** 函数逻辑区内容，支持纯文本、结构化字段、Vanilla 绘图节点或按子分区组织的混合列表 */
  body?: FunctionBody<InputChild>;
};

/**
 * `logicBlock` 的 Vanilla 创建选项，沿用独立逻辑结构块的全部配置并扩展逻辑区以支持嵌入 Vanilla 子图元
 * @description 传入的 `body` 可为纯文本、混合行项数组或按子分区组织的结构，其中嵌入的 Vanilla 子图元会在场景归一化阶段转换为 Core IR
 */
export type LogicBlockOptions = Omit<CodeEntityOptions<'logicBlock'>, 'body'> & {
  /** 逻辑主体内容，支持纯文本、结构化字段、Vanilla 绘图节点或按子分区组织的混合列表 */
  body?: FunctionBody<InputChild>;
};

/**
 * 判断逻辑区行项是否为不含节点 `type` 与嵌入 `adapter` 标识的结构化键值字段
 * @param row 待判断的逻辑区行项
 * @returns 行项为 `FunctionBodyField` 时返回 `true`
 */
const isFunctionBodyField = (row: FunctionBodyItem<InputChild>): row is FunctionBodyField =>
  typeof row === 'object' && !('type' in row) && !('adapter' in row);

/**
 * 判断逻辑区行项是否为需要经由场景上下文归一化的 Vanilla 嵌入绘图节点
 * @param row 待判断的逻辑区行项
 * @returns 行项既非纯文本也非结构化字段时返回 `true`
 */
const isFunctionBodyDrawing = (row: FunctionBodyItem<InputChild>): row is InputChild =>
  typeof row !== 'string' && !isFunctionBodyField(row);

/**
 * 为不含逻辑区嵌入子图元的代码实体构造直接下沉的 Vanilla 嵌入适配器
 * @template TProps 实体输入选项类型
 * @param kind 嵌入适配器的稳定类型标识
 * @param build 将实体选项构造为 `IRCodeEntity` 的工厂函数
 * @returns 下沉时生成对应 IR 节点并附带代码实体 provider 依赖的适配器
 */
const createEntityAdapter = <TProps>(
  kind: string,
  build: (props: TProps) => IRCodeEntity,
): InputEmbedAdapter<TProps> => ({
  kind,
  lower: props => ({ node: build(props), providerDependencies: codeEntityContribution }),
});

/**
 * 为支持在 `body` 内嵌入 Vanilla 子图元的代码实体（`functionBlock` 与 `logicBlock`）构造嵌入适配器
 * @description 若 `body` 为空、纯文本或不含嵌入绘图节点，会直接构建 IR 节点；若包含绘图节点（平铺行项或 `sections[].items` 内），
 * 则通过 `context.normalizeChildren` 统一归一化、回填原槽位、合并嵌套 provider 依赖并重映射运行时输入路径。
 * 当存在嵌入绘图节点但 `context.normalizeChildren` 缺失时，下沉过程会抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 * @template TOptions 包含可选 `body` 字段的代码实体选项类型
 * @param kind 嵌入适配器的稳定类型标识
 * @param entityType 所属代码实体的类型判别值，用于错误详情诊断
 * @param build 将归一化后的选项构造为 `IRCodeEntity` 的工厂函数
 * @returns 支持逻辑区子图元归一化的 Vanilla 嵌入适配器
 */
const createBodyEntityAdapter = <TOptions extends { body?: FunctionBody<InputChild> }>(
  kind: string,
  entityType: 'functionBlock' | 'logicBlock',
  build: (props: Omit<TOptions, 'body'> & { body?: FunctionBody }) => IRCodeEntity,
): InputEmbedAdapter<TOptions> => ({
  kind,
  lower({ body, ...rest }, context) {
    if (body === undefined || typeof body === 'string') {
      return {
        node: build({ ...rest, ...(body === undefined ? {} : { body }) }),
        providerDependencies: codeEntityContribution,
      };
    }

    const drawingPaths: Array<ReadonlyArray<string | number>> = [];
    const drawings: Array<InputChild> = [];

    if (Array.isArray(body)) {
      body.forEach((row, index) => {
        if (isFunctionBodyDrawing(row)) {
          drawings.push(row);
          drawingPaths.push(['body', index]);
        }
      });
    } else {
      body.sections.forEach((section, sectionIndex) => {
        section.items.forEach((item, itemIndex) => {
          if (isFunctionBodyDrawing(item)) {
            drawings.push(item);
            drawingPaths.push(['body', 'sections', sectionIndex, 'items', itemIndex]);
          }
        });
      });
    }

    if (drawings.length === 0) {
      return {
        node: build({ ...rest, body: body as FunctionBody }),
        providerDependencies: codeEntityContribution,
      };
    }

    if (!context.normalizeChildren) {
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        details: { type: entityType },
        message: 'Body drawings require a normalizeScene context.',
      });
    }

    const nested = context.normalizeChildren(drawings);
    let cursor = 0;
    const normalizedBody: FunctionBody = Array.isArray(body)
      ? body.map(row => (isFunctionBodyDrawing(row) ? nested.children[cursor++] : row))
      : {
          sections: body.sections.map(section => ({
            ...section,
            items: section.items.map(item => (isFunctionBodyDrawing(item) ? nested.children[cursor++] : item)),
          })),
        };

    return {
      node: build({ ...rest, body: normalizedBody }),
      providerDependencies: {
        roots: [...codeEntityContribution.roots, ...nested.providerDependencies.roots],
        providers: [...codeEntityContribution.providers, ...nested.providerDependencies.providers],
      },
      runtimeInputs: nested.runtimeInputs?.map(({ path, input }) => ({
        input,
        path: [...drawingPaths[Number(path[0])], ...path.slice(1)],
      })),
      authoringSites: nested.authoringSites,
    };
  },
});

/** 将具体对象结构块选项下沉为 `objectBlock` IR 节点并附带代码实体 provider 依赖的 Vanilla 嵌入适配器 */
export const objectBlockAdapter = createEntityAdapter('standard.objectBlock', createObjectBlock);

/** 将类型声明结构块选项下沉为 `typeBlock` IR 节点并附带代码实体 provider 依赖的 Vanilla 嵌入适配器 */
export const typeBlockAdapter = createEntityAdapter('standard.typeBlock', createTypeBlock);

/** 将类定义结构块选项下沉为 `classBlock` IR 节点并附带代码实体 provider 依赖的 Vanilla 嵌入适配器 */
export const classBlockAdapter = createEntityAdapter('standard.classBlock', createClassBlock);

/** 将类实例结构块选项下沉为 `instanceBlock` IR 节点并附带代码实体 provider 依赖的 Vanilla 嵌入适配器 */
export const instanceBlockAdapter = createEntityAdapter('standard.instanceBlock', createInstanceBlock);

/** 将分发包结构块选项下沉为 `packageBlock` IR 节点并附带代码实体 provider 依赖的 Vanilla 嵌入适配器 */
export const packageBlockAdapter = createEntityAdapter('standard.packageBlock', createPackageBlock);

/** 将模块结构块选项下沉为 `moduleBlock` IR 节点并附带代码实体 provider 依赖的 Vanilla 嵌入适配器 */
export const moduleBlockAdapter = createEntityAdapter('standard.moduleBlock', createModuleBlock);

/**
 * 将函数结构块选项下沉为 `functionBlock` IR 节点的 Vanilla 嵌入适配器
 * @description 当 `body` 中包含 Vanilla 嵌入式绘图节点时，会调用场景上下文的 `normalizeChildren` 统一归一化、回填原位置、
 * 合并嵌套 provider 依赖并重映射运行时输入路径；若此时缺少 `normalizeChildren`，将抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 */
export const functionBlockAdapter = createBodyEntityAdapter<FunctionBlockOptions>(
  'standard.functionBlock',
  'functionBlock',
  createFunctionBlock,
);

/**
 * 将独立逻辑结构块选项下沉为 `logicBlock` IR 节点的 Vanilla 嵌入适配器
 * @description 当 `body` 中包含 Vanilla 嵌入式绘图节点时，会调用场景上下文的 `normalizeChildren` 统一归一化、回填原位置、
 * 合并嵌套 provider 依赖并重映射运行时输入路径；若此时缺少 `normalizeChildren`，将抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 */
export const logicBlockAdapter = createBodyEntityAdapter<LogicBlockOptions>(
  'standard.logicBlock',
  'logicBlock',
  createLogicBlock,
);

/**
 * 创建具体对象结构块的 Vanilla 嵌入节点，用于展示实例属性、当前值以及可选的方法与泛型参数
 * @param props 对象结构块配置，指定 `id` 时会同时作为嵌入节点与编译后节点的标识
 * @returns 绑定 `objectBlockAdapter` 的嵌入节点，在场景归一化阶段展开为 `objectBlock` IR
 */
export const objectBlock = (props: CodeEntityOptions<'objectBlock'>): InputEmbed<CodeEntityOptions<'objectBlock'>> =>
  embed({ adapter: objectBlockAdapter, props, id: props.id });

/**
 * 创建类型声明结构块的 Vanilla 嵌入节点，支持通过类型表达式或结构成员列表展示类型定义
 * @param props 类型结构块配置，指定 `id` 时会同时作为嵌入节点与编译后节点的标识
 * @returns 绑定 `typeBlockAdapter` 的嵌入节点，在场景归一化阶段展开为 `typeBlock` IR
 */
export const typeBlock = (props: CodeEntityOptions<'typeBlock'>): InputEmbed<CodeEntityOptions<'typeBlock'>> =>
  embed({ adapter: typeBlockAdapter, props, id: props.id });

/**
 * 创建类定义结构块的 Vanilla 嵌入节点，用于展示实例与静态成员、访问修饰符、泛型参数及构造函数
 * @param props 类结构块配置，指定 `id` 时会同时作为嵌入节点与编译后节点的标识
 * @returns 绑定 `classBlockAdapter` 的嵌入节点，在场景归一化阶段展开为 `classBlock` IR
 */
export const classBlock = (props: CodeEntityOptions<'classBlock'>): InputEmbed<CodeEntityOptions<'classBlock'>> =>
  embed({ adapter: classBlockAdapter, props, id: props.id });

/**
 * 创建类实例结构块的 Vanilla 嵌入节点，用于展示运行时属性值、所属类名、构造调用及成员方法
 * @param props 实例结构块配置，指定 `id` 时会同时作为嵌入节点与编译后节点的标识
 * @returns 绑定 `instanceBlockAdapter` 的嵌入节点，在场景归一化阶段展开为 `instanceBlock` IR
 */
export const instanceBlock = (
  props: CodeEntityOptions<'instanceBlock'>,
): InputEmbed<CodeEntityOptions<'instanceBlock'>> => embed({ adapter: instanceBlockAdapter, props, id: props.id });

/**
 * 创建函数结构块的 Vanilla 嵌入节点，用于展示泛型参数、形参列表、返回值及可嵌入子图的逻辑区
 * @param props 函数结构块配置，其中 `body` 可混排纯文本、结构化字段与 Vanilla 子图元；指定 `id` 时同时作为嵌入与节点标识
 * @returns 绑定 `functionBlockAdapter` 的嵌入节点，在场景归一化阶段展开为 `functionBlock` IR 并归一化逻辑区内的子图元
 */
export const functionBlock = (props: FunctionBlockOptions): InputEmbed<FunctionBlockOptions> =>
  embed({ adapter: functionBlockAdapter, props, id: props.id });

/**
 * 创建独立逻辑结构块的 Vanilla 嵌入节点，用于展示规则、阶段或状态流转并支持在逻辑区内嵌入子图元
 * @param props 逻辑结构块配置，其中 `body` 可混排纯文本、结构化字段与 Vanilla 子图元；指定 `id` 时同时作为嵌入与节点标识
 * @returns 绑定 `logicBlockAdapter` 的嵌入节点，在场景归一化阶段展开为 `logicBlock` IR 并归一化逻辑区内的子图元
 */
export const logicBlock = (props: LogicBlockOptions): InputEmbed<LogicBlockOptions> =>
  embed({ adapter: logicBlockAdapter, props, id: props.id });

/**
 * 创建分发包结构块的 Vanilla 嵌入节点，用于展示上游依赖、子路径入口、内部子模块与包级公开导出
 * @param props 分发包结构块配置，指定 `id` 时会同时作为嵌入节点与编译后节点的标识
 * @returns 绑定 `packageBlockAdapter` 的嵌入节点，在场景归一化阶段展开为 `packageBlock` IR
 */
export const packageBlock = (props: CodeEntityOptions<'packageBlock'>): InputEmbed<CodeEntityOptions<'packageBlock'>> =>
  embed({ adapter: packageBlockAdapter, props, id: props.id });

/**
 * 创建模块结构块的 Vanilla 嵌入节点，用于展示外部导入、子模块、公开导出与内部实现成员
 * @param props 模块结构块配置，指定 `id` 时会同时作为嵌入节点与编译后节点的标识
 * @returns 绑定 `moduleBlockAdapter` 的嵌入节点，在场景归一化阶段展开为 `moduleBlock` IR
 */
export const moduleBlock = (props: CodeEntityOptions<'moduleBlock'>): InputEmbed<CodeEntityOptions<'moduleBlock'>> =>
  embed({ adapter: moduleBlockAdapter, props, id: props.id });
