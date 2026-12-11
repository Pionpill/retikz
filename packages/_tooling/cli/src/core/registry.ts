import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { SceneSchema } from '@retikz/core';

import { isRetikzCliError, RetikzCliError, RetikzCliErrorCode } from './error.js';
import { selectSchema } from './schema-query.js';

/** CLI 查询目录中的单个包摘要 */
export interface SchemaPackageSummary {
  /** 命令行查询使用的包短名 */
  name: string;
  /** 对应的 npm 包名 */
  packageName: string;
  /** 包的能力简介 */
  description: string;
}

/** `retikz schema` 的返回结构 */
export interface SchemaPackagesResult {
  /** 当前 CLI 支持查询的包列表 */
  packages: Array<SchemaPackageSummary>;
}

/** 功能包清单中的单个组件摘要 */
export interface SchemaCatalogEntry {
  /** 组件查询名 */
  name: string;
  /** 组件用途简介 */
  description: string;
}

/** `retikz schema <package>` 的返回结构 */
export interface SchemaCatalogResult {
  /** 已解析的 npm 包名 */
  packageName: string;
  /** 实际解析到的包版本 */
  version: string;
  /** 按名称排序的可查询组件列表 */
  schemas: Array<SchemaCatalogEntry>;
}

/** `retikz schema <package> <name>` 的返回结构 */
export interface SchemaDetailResult {
  /** 已解析的 npm 包名 */
  packageName: string;
  /** 实际解析到的包版本 */
  version: string;
  /** 查询命中的组件名 */
  name: string;
  /** 组件用途简介 */
  description: string;
  /** 输入侧属性视图；depth 为 0 时提供完整契约 */
  schema: Record<string, unknown>;
}

/** `describeSchema` 三级查询的联合结果 */
export type SchemaDescriptionResult = SchemaPackagesResult | SchemaCatalogResult | SchemaDetailResult;

interface CatalogEntry {
  description: string;
  schema: string;
}

const PACKAGES = [
  {
    name: 'core',
    packageName: '@retikz/core',
    description: 'Kernel scenes, nodes, paths, coordinates and scopes.',
    load: async (): Promise<Record<string, unknown>> => import('@retikz/core'),
  },
] as const;

/** CLI 当前注册的可查询包短名列表 */
export const supportedPackageNames = (): Array<string> => PACKAGES.map(pkg => pkg.name);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isNonBlankString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

const findPackageMetadata = (name: string, startDirectory: string): { directory: string; version: string } => {
  let directory = startDirectory;

  for (;;) {
    try {
      const pkg = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
      if (pkg.name === name && typeof pkg.version === 'string') return { directory, version: pkg.version };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }

    const parent = dirname(directory);
    if (parent === directory) {
      throw new RetikzCliError({
        code: RetikzCliErrorCode.Metadata,
        message: `Cannot locate metadata for ${name}.`,
      });
    }
    directory = parent;
  }
};

/** 由实际解析到的公开入口定位包元数据，不假设 node_modules 或 pnpm 布局 */
export const installedPackage = (name: string): { directory: string; version: string } => {
  if (name === '@retikz/cli') {
    return findPackageMetadata(name, dirname(fileURLToPath(import.meta.url)));
  }

  const entry = name === '@retikz/render' ? '@retikz/render/svg' : name;
  return findPackageMetadata(name, dirname(fileURLToPath(import.meta.resolve(entry))));
};

const fail = (receiptCode: string, message: string, exitCode: number, cause?: unknown): never => {
  throw new RetikzCliError({
    code: exitCode === 2 ? RetikzCliErrorCode.Argument : RetikzCliErrorCode.Metadata,
    message,
    details: { exitCode, receiptCode },
    cause,
  });
};

const createCatalogInternalError = (
  packageName: string,
  version: string,
  target: string,
  reason: string,
  cause?: unknown,
): never =>
  fail('INTERNAL', `Invalid schema catalog or definition in ${packageName}@${version}: ${target}. ${reason}`, 1, cause);

const readCatalogComponents = (
  catalogPath: string,
  packageName: string,
  version: string,
  target: string,
): Record<string, CatalogEntry> => {
  const parsed: unknown = JSON.parse(readFileSync(catalogPath, 'utf8'));
  if (!isRecord(parsed) || !isRecord(parsed.components)) {
    return createCatalogInternalError(packageName, version, target, 'Schema catalog must define a components object.');
  }

  const components: Record<string, CatalogEntry> = Object.create(null);
  for (const [key, entry] of Object.entries(parsed.components)) {
    if (!isRecord(entry) || !isNonBlankString(entry.description) || !isNonBlankString(entry.schema)) {
      return createCatalogInternalError(packageName, version, target, `Invalid schema catalog entry '${key}'.`);
    }
    components[key] = { description: entry.description, schema: entry.schema };
  }

  return components;
};

/**
 * 按已安装功能包的公开目录查询输入侧 JSON Schema，不从用户输入推导导出名
 * @param packageId 可选的包短名；省略时返回受支持的包目录
 * @param name 可选的组件查询名；省略时返回该包可查询组件目录
 * @param options 作者属性路径与展开深度，默认一级，0 表示完整契约
 * @returns 包目录、组件目录或指定组件的 JSON Schema 描述
 */
export const describeSchema = async (
  packageId?: string,
  name?: string,
  options: Readonly<{ path?: string; depth?: number }> = {},
): Promise<SchemaDescriptionResult> => {
  const depth = options.depth ?? 1;
  if (!Number.isSafeInteger(depth) || depth < 0) return fail('ARGUMENT', 'depth must be a non-negative integer.', 2);
  if ((!packageId || !name) && (options.path !== undefined || options.depth !== undefined)) {
    return fail('ARGUMENT', 'Schema query options require a package and component name.', 2);
  }
  if (packageId === undefined) {
    return {
      packages: PACKAGES.map(({ name: id, packageName, description }) => ({ name: id, packageName, description })),
    };
  }

  const pkg = PACKAGES.find(item => item.name === packageId);
  if (!pkg) {
    return fail('UNKNOWN_PACKAGE', `Unknown package '${packageId}'. Run 'retikz schema' to list packages.`, 2);
  }

  const { packageName } = pkg;
  let catalogPath: string;
  let version: string;

  try {
    const installed = installedPackage(packageName);
    version = installed.version;
    catalogPath = join(installed.directory, 'skills', `retikz-${pkg.name}`, 'manifest.json');
  } catch (error) {
    return fail('PACKAGE_UNAVAILABLE', `Cannot resolve a compatible installation of ${packageName}.`, 4, error);
  }

  try {
    const target = name ?? 'index';
    const components = readCatalogComponents(catalogPath, packageName, version, target);

    if (name === undefined) {
      return {
        packageName,
        version,
        schemas: Object.keys(components)
          .sort()
          .map(key => ({ name: key, description: components[key].description })),
      };
    }

    if (!Object.hasOwn(components, name)) {
      return fail(
        'UNKNOWN_SCHEMA',
        `Unknown schema '${name}' in ${packageName}. Run 'retikz schema ${packageId}' to list schemas.`,
        2,
      );
    }

    const component = components[name];
    const module = await pkg.load();
    const schema = module[component.schema] as typeof SceneSchema | undefined;
    if (!schema || typeof schema.toJSONSchema !== 'function') {
      return createCatalogInternalError(packageName, version, name, `Missing Zod schema export '${component.schema}'.`);
    }

    const full = schema.toJSONSchema({ io: 'input', reused: 'ref', unrepresentable: 'any' });
    const selected = selectSchema(full, options.path, depth);
    if (!selected)
      return fail('UNKNOWN_SCHEMA_PATH', `Unknown property path '${options.path}' in ${packageId}.${name}.`, 2);
    return {
      packageName,
      version,
      name,
      description: component.description,
      schema: selected,
    };
  } catch (error) {
    if (isRetikzCliError(error)) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    return createCatalogInternalError(packageName, version, name ?? 'index', reason, error);
  }
};
