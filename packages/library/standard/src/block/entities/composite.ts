import { defineComposite } from '@retikz/core';
import type { CompositeSlotTransfer, CoreDependencyProvider, CoreProviderContribution, IRChild } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import { pickDefined } from '@retikz/foundation';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';

import { surfaceProvider } from '../../presentation';
import { blockProviders } from '../composite';
import { evaluateBlockChild } from '../evaluate';
import { block, blockContent, blockDescription, blockField, blockHeader, blockSection, blockTitle } from '../factories';
import { BlockSchema } from '../schema';
import { CodeEntitySchema } from './schema';
import type {
  CodeEntityKind,
  CodeEntityOptions,
  FunctionBodyField,
  FunctionBodyItem,
  FunctionBodySection,
  IRCodeEntity,
} from './schema';

const SURFACE_KEYS = BlockSchema.omit({ namespace: true, type: true, children: true }).keyof().options;

const ENTITY_THEMES = {
  objectBlock: ['Object', '#2563eb'],
  typeBlock: ['Type', '#2563eb'],
  classBlock: ['Class', '#15803d'],
  instanceBlock: ['Instance', '#15803d'],
  functionBlock: ['Function', '#c2410c'],
  logicBlock: ['Logic', '#7c3aed'],
  packageBlock: ['Package', '#7c3aed'],
  moduleBlock: ['Module', '#7c3aed'],
} as const;

const VISIBILITY_MARKER = { private: '- ', protected: '# ', public: '+ ' } as const;

type FunctionSource = Extract<IRCodeEntity, { type: 'functionBlock' }>;

type BodySource = Extract<IRCodeEntity, { type: 'functionBlock' | 'logicBlock' }>;

type PackageSource = Extract<IRCodeEntity, { type: 'packageBlock' }>;

type ModuleSource = Extract<IRCodeEntity, { type: 'moduleBlock' }>;

type ClassSource = Extract<IRCodeEntity, { type: 'classBlock' }>;

type ModuleEntry = NonNullable<PackageSource['entries']>[number];

type Parameter = NonNullable<FunctionSource['params']>[number];

type SectionKey = NonNullable<IRCodeEntity['sectionOrder']>[number];

type Member = NonNullable<
  ClassSource['attributes'] | Extract<IRCodeEntity, { type: 'instanceBlock' }>['constructors'] | ClassSource['methods']
>[number];

const parameterText = (parameter: Parameter): string => {
  if (typeof parameter === 'string') return parameter;
  const { name, optional, type, defaultValue } = parameter;

  return (
    name + (optional ? '?' : '') + (type ? `: ${type}` : '') + (defaultValue === undefined ? '' : ` = ${defaultValue}`)
  );
};

const signature = (params: Array<Parameter> = [], returns?: string): string =>
  `(${params.map(parameterText).join(', ')})` + (returns ? `: ${returns}` : '');

const callableTextRow = (text: string, prefix: string, fallbackName = ''): IRChild => {
  const start = text.search(/[<(]/u);
  const name = start < 0 ? text : text.slice(0, start).trimEnd();

  return blockField({ label: prefix + (name || fallbackName), value: start < 0 ? '' : text.slice(start) });
};

const parameterRow = (parameter: Parameter): IRChild => {
  if (typeof parameter === 'string') {
    const start = parameter.search(/[:=]/u);
    if (start < 0) return blockField({ label: parameter, value: '' });

    return blockField({
      label: parameter.slice(0, start).trimEnd(),
      value: parameter.slice(start + (parameter[start] === ':' ? 1 : 0)).trimStart(),
    });
  }

  const { id, name, optional, type, defaultValue } = parameter;
  const value = [type, defaultValue === undefined ? undefined : `= ${defaultValue}`]
    .filter(part => part !== undefined)
    .join(' ');

  return blockField({ id, label: name + (optional ? '?' : ''), value });
};

const textRow = (row: string | { id?: string; text: string }): IRChild =>
  typeof row === 'string' ? blockField({ value: row }) : blockField({ id: row.id, value: row.text });

const moduleEntryRow = (entry: ModuleEntry): IRChild => {
  if (typeof entry === 'string') return blockField({ value: entry });
  const { id, name, value, direction } = entry;

  return value === undefined
    ? blockField({ id, value: name, direction })
    : blockField({ id, label: name, value, direction });
};

const addModuleSections = (source: PackageSource | ModuleSource, sections: Map<SectionKey, Array<IRChild>>): void => {
  const groups: ReadonlyArray<readonly [SectionKey, ReadonlyArray<ModuleEntry> | undefined]> =
    source.type === 'packageBlock'
      ? [
          ['dependencies', source.dependencies],
          ['entries', source.entries],
          ['modules', source.modules],
          ['exports', source.exports],
        ]
      : [
          ['imports', source.imports],
          ['modules', source.modules],
          ['exports', source.exports],
          ['internals', source.internals],
        ];

  for (const [key, rows] of groups) {
    if (rows?.length) sections.set(key, rows.map(moduleEntryRow));
  }
};

const isFunctionBodyField = (item: FunctionBodyItem): item is FunctionBodyField =>
  typeof item === 'object' && !('type' in item);

const isFunctionBodySections = (
  body: NonNullable<FunctionSource['body']>,
): body is { sections: Array<FunctionBodySection> } =>
  typeof body === 'object' && !Array.isArray(body) && 'sections' in body;

const lowerFunctionBodyItem = (item: FunctionBodyItem): IRChild =>
  typeof item === 'string'
    ? blockField({ value: item })
    : isFunctionBodyField(item)
      ? blockField({ id: item.id, label: item.label, value: item.value, direction: item.direction })
      : item;

const visibilityOf = (member: Member): keyof typeof VISIBILITY_MARKER =>
  typeof member === 'object' ? (member.visibility ?? 'public') : 'public';

const addMemberSections = (
  source: Exclude<IRCodeEntity, BodySource | PackageSource | ModuleSource>,
  sections: Map<SectionKey, Array<IRChild>>,
): void => {
  const isClass = source.type === 'classBlock' || source.type === 'instanceBlock';
  const classSource = source.type === 'classBlock' ? source : undefined;
  const overloads =
    classSource && Array.isArray(classSource.constructor) && Object.hasOwn(classSource, 'constructor')
      ? classSource.constructor
      : undefined;
  const instanceConstructors = source.type === 'instanceBlock' ? source.constructors : undefined;
  const { attributes, methods } = source;

  const show =
    isClass &&
    (source.showVisibility ??
      [
        attributes,
        classSource?.staticAttributes,
        overloads,
        instanceConstructors,
        methods,
        classSource?.staticMethods,
      ].some(group => group?.some(member => visibilityOf(member) !== 'public')));
  const prefix = (member: Member) => (show ? VISIBILITY_MARKER[visibilityOf(member)] : '');

  const addAttributes = (key: 'attributes' | 'staticAttributes', rows: typeof attributes) => {
    if (!rows?.length) return;
    sections.set(
      key,
      rows.map(member => {
        if (typeof member === 'string') return textRow(prefix(member) + member);
        const { id, name, optional, type, value } = member;
        const label = prefix(member) + name + (optional ? '?' : '');
        if (type === undefined && value === undefined) return textRow({ id, text: label });

        const detail = [type, value === undefined ? undefined : String(value)]
          .filter(part => part !== undefined)
          .join(' = ');

        return blockField({ id, label, value: detail });
      }),
    );
  };

  const addMethods = (key: 'methods' | 'staticMethods', rows: typeof methods) => {
    if (!rows?.length) return;
    sections.set(
      key,
      rows.map(member =>
        typeof member === 'string'
          ? callableTextRow(member, prefix(member))
          : blockField({
              id: member.id,
              label: prefix(member) + member.name,
              value: signature(member.params, member.returns),
            }),
      ),
    );
  };

  addAttributes('attributes', attributes);
  addAttributes('staticAttributes', classSource?.staticAttributes);

  const constructors = overloads ?? instanceConstructors;
  if (constructors?.length) {
    const isInstance = source.type === 'instanceBlock';
    const name = isInstance ? (source.className ?? source.name) : 'constructor';
    sections.set(
      isInstance ? 'constructors' : 'constructor',
      constructors.map(member =>
        typeof member === 'string'
          ? callableTextRow(member, prefix(member), name)
          : blockField({ id: member.id, label: prefix(member) + name, value: signature(member.params) }),
      ),
    );
  }

  addMethods('methods', methods);
  addMethods('staticMethods', classSource?.staticMethods);
};

const defaultSectionTitle = (key: SectionKey, entityType: CodeEntityKind): string => {
  switch (key) {
    case 'staticAttributes':
      return 'Static Attributes';
    case 'staticMethods':
      return 'Static Methods';
    case 'body':
      return entityType === 'logicBlock' ? 'Logic' : 'Body';
    default:
      return key[0].toUpperCase() + key.slice(1);
  }
};

const defaultSectionFieldDirection = (key: SectionKey): 'column' | undefined => {
  switch (key) {
    case 'methods':
    case 'staticMethods':
    case 'constructor':
    case 'constructors':
      return 'column';
    default:
      return undefined;
  }
};

/** 将代码实体投影为 Standard Block，并保持重排后的 body 绘图槽绑定 */
const expandCodeEntity = (source: IRCodeEntity) => {
  const { name, description, sectionOrder, color, type } = source;
  const templates = 'templates' in source ? source.templates : undefined;
  const sectionIds: Readonly<Record<string, string | undefined>> | undefined = source.sectionIds;
  const sectionTitles: Readonly<Record<string, string | undefined>> | undefined = source.sectionTitles;
  const sectionFootnotes: Readonly<Record<string, string | undefined>> | undefined = source.sectionFootnotes;
  const sectionFieldDirections: Readonly<Record<string, 'row' | 'column' | undefined>> | undefined =
    source.sectionFieldDirections;
  const [label, defaultColor] = ENTITY_THEMES[type];

  const sections = new Map<SectionKey, Array<IRChild>>();
  if (templates?.length) sections.set('templates', templates.map(textRow));

  let bodySections: Array<FunctionBodySection> | undefined;
  switch (source.type) {
    case 'logicBlock':
    case 'functionBlock': {
      if (source.type === 'functionBlock' && source.params?.length)
        sections.set('params', source.params.map(parameterRow));

      if (source.body !== undefined) {
        if (isFunctionBodySections(source.body)) {
          if (source.body.sections.length) {
            bodySections = source.body.sections;
            sections.set('body', []);
          }
        } else {
          const lines = typeof source.body === 'string' ? [source.body] : source.body;
          if (lines.length) sections.set('body', lines.map(lowerFunctionBodyItem));
        }
      }

      const result = source.type === 'functionBlock' ? source.returns : undefined;
      if (typeof result === 'object' && 'fields' in result) {
        if (result.fields.length) sections.set('returns', result.fields.map(parameterRow));
      } else if (result !== undefined) {
        sections.set('returns', [textRow(result)]);
      }
      break;
    }
    case 'packageBlock':
    case 'moduleBlock':
      addModuleSections(source, sections);
      break;
    case 'typeBlock':
      if (source.definition) sections.set('definition', [textRow(source.definition)]);
      addMemberSections(source, sections);
      break;
    case 'objectBlock':
    case 'classBlock':
    case 'instanceBlock':
      addMemberSections(source, sections);
      break;
  }

  const title = source.type === 'instanceBlock' && source.className ? `${name}: ${source.className}` : name;
  const header = blockHeader({
    suffix: { type: 'node', text: label },
    children: [blockTitle({ text: title }), ...(description ? [blockDescription({ text: description })] : [])],
  });

  const children: Array<IRChild> = [];
  const slots: Array<CompositeSlotTransfer> = [];
  const hidden = source.hiddenSectionTitles;
  const hiddenKeys = new Set<SectionKey>(Array.isArray(hidden) ? hidden : []);
  const hasCustomBodyTitle =
    sectionTitles !== undefined && Object.hasOwn(sectionTitles, 'body') && sectionTitles.body !== undefined;

  for (const key of new Set([...(sectionOrder ?? []), ...sections.keys()])) {
    const rows = sections.get(key);
    if (!rows) continue;

    if (key === 'body' && bodySections !== undefined) {
      const defaultDirection =
        sectionFieldDirections && Object.hasOwn(sectionFieldDirections, 'body')
          ? sectionFieldDirections.body
          : undefined;
      const bodyHidden = hidden === true || hiddenKeys.has('body');

      bodySections.forEach((section, sectionIndex) => {
        const targetIndex = children.length;
        section.items.forEach((item, itemIndex) => {
          if (typeof item !== 'string' && !isFunctionBodyField(item)) {
            slots.push({
              from: ['body', 'sections', sectionIndex, 'items', itemIndex],
              to: ['children', 1, 'children', targetIndex, 'children', itemIndex],
            });
          }
        });

        children.push(
          blockSection({
            id: section.id,
            title: section.title ?? 'Body',
            footnote: section.footnote,
            fieldDirection: section.fieldDirection ?? defaultDirection,
            hideTitle: section.title === undefined ? true : (section.hideTitle ?? bodyHidden),
            children: section.items.map(lowerFunctionBodyItem),
          }),
        );
      });
      continue;
    }

    if (
      key === 'body' &&
      (source.type === 'functionBlock' || source.type === 'logicBlock') &&
      Array.isArray(source.body)
    ) {
      source.body.forEach((item, index) => {
        if (typeof item !== 'string' && !isFunctionBodyField(item))
          slots.push({ from: ['body', index], to: ['children', 1, 'children', children.length, 'children', index] });
      });
    }

    const customTitle = sectionTitles && Object.hasOwn(sectionTitles, key) ? sectionTitles[key] : undefined;
    const customDirection =
      sectionFieldDirections && Object.hasOwn(sectionFieldDirections, key) ? sectionFieldDirections[key] : undefined;

    children.push(
      blockSection({
        id: sectionIds && Object.hasOwn(sectionIds, key) ? sectionIds[key] : undefined,
        title: customTitle ?? defaultSectionTitle(key, source.type),
        footnote: sectionFootnotes && Object.hasOwn(sectionFootnotes, key) ? sectionFootnotes[key] : undefined,
        fieldDirection: customDirection ?? defaultSectionFieldDirection(key),
        hideTitle:
          hidden === undefined
            ? key === 'templates' || key === 'constructor' || (source.type === 'logicBlock' && !hasCustomBodyTitle)
            : hidden === true || hiddenKeys.has(key),
        children: rows,
      }),
    );
  }

  const surface = pickDefined(source, SURFACE_KEYS);

  return {
    node: block({
      ...surface,
      color: color ?? defaultColor,
      children: [header, ...(children.length ? [blockContent({ children })] : [])],
    }),
    slots,
  };
};

const definitions = CodeEntitySchema.options.map(schema =>
  defineComposite<'standard', CodeEntityKind, IRCodeEntity>({
    namespace: 'standard',
    type: ('options' in schema ? schema.options[0] : schema).shape.type.value,
    schema,
    compile: (source, context) => {
      const { node, slots } = expandCodeEntity(source);
      return evaluateBlockChild(context, context.transferChild(node, slots));
    },
  }),
);

const providers: Array<CoreDependencyProvider> = definitions.map(definition => ({
  key: { capability: 'composite', namespace: 'standard', type: definition.type },
  dependencies: blockProviders.map(provider => provider.key),
  makeDefinition: () => definition,
}));

/** 代码实体结构块家族的按需依赖贡献 */
export const codeEntityContribution: CoreProviderContribution = {
  roots: providers.map(provider => provider.key),
  providers: [
    ...providers,
    ...blockProviders,
    gridLayoutProvider,
    flexLayoutProvider,
    surfaceProvider,
    pathClipProvider,
  ],
};

/** 创建持久化 ObjectBlock Source */
export const createObjectBlock = (
  options: CodeEntityOptions<'objectBlock'>,
): Extract<IRCodeEntity, { type: 'objectBlock' }> => ({ ...options, namespace: 'standard', type: 'objectBlock' });

/** 创建持久化 TypeBlock Source */
export const createTypeBlock = (
  options: CodeEntityOptions<'typeBlock'>,
): Extract<IRCodeEntity, { type: 'typeBlock' }> => ({ ...options, namespace: 'standard', type: 'typeBlock' });

/** 创建持久化 ClassBlock Source */
export const createClassBlock = (
  options: CodeEntityOptions<'classBlock'>,
): Extract<IRCodeEntity, { type: 'classBlock' }> => ({ ...options, namespace: 'standard', type: 'classBlock' });

/** 创建持久化 InstanceBlock Source */
export const createInstanceBlock = (
  options: CodeEntityOptions<'instanceBlock'>,
): Extract<IRCodeEntity, { type: 'instanceBlock' }> => ({ ...options, namespace: 'standard', type: 'instanceBlock' });

/** 创建持久化 FunctionBlock Source */
export const createFunctionBlock = (
  options: CodeEntityOptions<'functionBlock'>,
): Extract<IRCodeEntity, { type: 'functionBlock' }> => ({ ...options, namespace: 'standard', type: 'functionBlock' });

/** 创建持久化 LogicBlock Source */
export const createLogicBlock = (
  options: CodeEntityOptions<'logicBlock'>,
): Extract<IRCodeEntity, { type: 'logicBlock' }> => ({ ...options, namespace: 'standard', type: 'logicBlock' });

/** 创建持久化 PackageBlock Source */
export const createPackageBlock = (
  options: CodeEntityOptions<'packageBlock'>,
): Extract<IRCodeEntity, { type: 'packageBlock' }> => ({ ...options, namespace: 'standard', type: 'packageBlock' });

/** 创建持久化 ModuleBlock Source */
export const createModuleBlock = (
  options: CodeEntityOptions<'moduleBlock'>,
): Extract<IRCodeEntity, { type: 'moduleBlock' }> => ({ ...options, namespace: 'standard', type: 'moduleBlock' });
