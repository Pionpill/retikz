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

/** FunctionBlock 的 Vanilla 作者输入，允许在逻辑区内嵌入 Vanilla 子图 */
export type FunctionBlockOptions = Omit<CodeEntityOptions<'functionBlock'>, 'body'> & {
  body?: FunctionBody<InputChild>;
};

/** LogicBlock 的 Vanilla 作者输入，允许在逻辑区内嵌入 Vanilla 子图 */
export type LogicBlockOptions = Omit<CodeEntityOptions<'logicBlock'>, 'body'> & {
  body?: FunctionBody<InputChild>;
};

const isFunctionBodyField = (row: FunctionBodyItem<InputChild>): row is FunctionBodyField =>
  typeof row === 'object' && !('type' in row) && !('adapter' in row);

const isFunctionBodyDrawing = (row: FunctionBodyItem<InputChild>): row is InputChild =>
  typeof row !== 'string' && !isFunctionBodyField(row);

const createEntityAdapter = <TProps>(
  kind: string,
  build: (props: TProps) => IRCodeEntity,
): InputEmbedAdapter<TProps> => ({
  kind,
  lower: props => ({ node: build(props), providerDependencies: codeEntityContribution }),
});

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

/** ObjectBlock 的 Vanilla 嵌入适配器 */
export const objectBlockAdapter = createEntityAdapter('standard.objectBlock', createObjectBlock);

/** TypeBlock 的 Vanilla 嵌入适配器 */
export const typeBlockAdapter = createEntityAdapter('standard.typeBlock', createTypeBlock);

/** ClassBlock 的 Vanilla 嵌入适配器 */
export const classBlockAdapter = createEntityAdapter('standard.classBlock', createClassBlock);

/** InstanceBlock 的 Vanilla 嵌入适配器 */
export const instanceBlockAdapter = createEntityAdapter('standard.instanceBlock', createInstanceBlock);

/** PackageBlock 的 Vanilla 嵌入适配器 */
export const packageBlockAdapter = createEntityAdapter('standard.packageBlock', createPackageBlock);

/** ModuleBlock 的 Vanilla 嵌入适配器 */
export const moduleBlockAdapter = createEntityAdapter('standard.moduleBlock', createModuleBlock);

/** FunctionBlock 的 Vanilla 嵌入适配器 */
export const functionBlockAdapter = createBodyEntityAdapter<FunctionBlockOptions>(
  'standard.functionBlock',
  'functionBlock',
  createFunctionBlock,
);

/** LogicBlock 的 Vanilla 嵌入适配器 */
export const logicBlockAdapter = createBodyEntityAdapter<LogicBlockOptions>(
  'standard.logicBlock',
  'logicBlock',
  createLogicBlock,
);

/** 通过 Vanilla adapter 声明 Standard ObjectBlock */
export const objectBlock = (props: CodeEntityOptions<'objectBlock'>): InputEmbed<CodeEntityOptions<'objectBlock'>> =>
  embed({ adapter: objectBlockAdapter, props, id: props.id });

/** 通过 Vanilla adapter 声明 Standard TypeBlock */
export const typeBlock = (props: CodeEntityOptions<'typeBlock'>): InputEmbed<CodeEntityOptions<'typeBlock'>> =>
  embed({ adapter: typeBlockAdapter, props, id: props.id });

/** 通过 Vanilla adapter 声明 Standard ClassBlock */
export const classBlock = (props: CodeEntityOptions<'classBlock'>): InputEmbed<CodeEntityOptions<'classBlock'>> =>
  embed({ adapter: classBlockAdapter, props, id: props.id });

/** 通过 Vanilla adapter 声明 Standard InstanceBlock */
export const instanceBlock = (
  props: CodeEntityOptions<'instanceBlock'>,
): InputEmbed<CodeEntityOptions<'instanceBlock'>> => embed({ adapter: instanceBlockAdapter, props, id: props.id });

/** 通过 Vanilla adapter 声明 Standard FunctionBlock */
export const functionBlock = (props: FunctionBlockOptions): InputEmbed<FunctionBlockOptions> =>
  embed({ adapter: functionBlockAdapter, props, id: props.id });

/** 通过 Vanilla adapter 声明 Standard LogicBlock */
export const logicBlock = (props: LogicBlockOptions): InputEmbed<LogicBlockOptions> =>
  embed({ adapter: logicBlockAdapter, props, id: props.id });

/** 通过 Vanilla adapter 声明 Standard PackageBlock */
export const packageBlock = (props: CodeEntityOptions<'packageBlock'>): InputEmbed<CodeEntityOptions<'packageBlock'>> =>
  embed({ adapter: packageBlockAdapter, props, id: props.id });

/** 通过 Vanilla adapter 声明 Standard ModuleBlock */
export const moduleBlock = (props: CodeEntityOptions<'moduleBlock'>): InputEmbed<CodeEntityOptions<'moduleBlock'>> =>
  embed({ adapter: moduleBlockAdapter, props, id: props.id });
