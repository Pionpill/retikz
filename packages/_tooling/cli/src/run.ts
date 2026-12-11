import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { rename, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import type { Readable } from 'node:stream';
import { parseArgs } from 'node:util';

import { isRetikzCliError, RetikzCliError, RetikzCliErrorCode } from './core/error.js';
import type { Diagnostic } from './core/index.js';
import { describeSchema } from './core/registry.js';
import { inspectRuntime } from './doctor.js';

const usage =
  'Usage: retikz doctor | schema [<package> [<name> [--path <field.path>] [--depth <levels>]]] | validate <file|-> | render <file|-> -o <output.svg|output.png> [--theme light|dark]. Schema depth: 1 by default, 0 for full detail. PNG options: --dpr <scale> --bg <color>. Add --json for a machine receipt.';

const VALUE_OPTIONS = new Set(['-o', '--output', '--theme', '--dpr', '--bg', '--path', '--depth']);

const PARSE_OPTIONS = {
  path: { type: 'string' },
  depth: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  json: { type: 'boolean' },
  output: { type: 'string', short: 'o' },
  theme: { type: 'string' },
  dpr: { type: 'string' },
  bg: { type: 'string' },
} as const;

interface CommandResult {
  data?: unknown;
  warnings?: Array<Diagnostic>;
  artifacts?: Array<{ path: string; format: string; bytes: number }>;
  rawText?: string;
}

interface CommandIO {
  /** 标准输入流 */
  stdin: Readable;
  /** 标准输出写入回调 */
  stdout: (text: string) => void;
  /** 标准错误写入回调 */
  stderr: (text: string) => void;
}

const createArgumentError = (message: string, cause?: unknown): RetikzCliError =>
  new RetikzCliError({
    code: RetikzCliErrorCode.Argument,
    message,
    details: { exitCode: 2, receiptCode: 'ARGUMENT' },
    cause,
  });

/** 在参数解析失败时按选项语法预扫 `--json` 与首个子命令，避免选项值误触发回执模式 */
const inspectRawArgs = (argv: ReadonlyArray<string>): { json: boolean; command: string } => {
  let json = false;
  let command = '';

  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    if (token === '--') break;
    if (VALUE_OPTIONS.has(token)) {
      index++;
      continue;
    }
    if (token === '--json') {
      json = true;
      continue;
    }
    if (!token.startsWith('-') && !command) {
      command = token;
    }
  }

  return { json, command };
};

/** 从文件或标准输入读取 UTF-8 JSON；两条路径使用相同的大小与解析规则 */
const readInput = async (input: Readable): Promise<unknown> => {
  const chunks: Array<Buffer> = [];
  let bytes = 0;

  for await (const chunk of input) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > 8 * 1024 * 1024) {
      throw new RetikzCliError({
        code: RetikzCliErrorCode.Input,
        message: 'IR exceeds 8 MiB.',
        details: { diagnostics: [{ code: 'IR_LIMIT', message: 'IR exceeds 8 MiB.' }], exitCode: 3 },
      });
    }
    chunks.push(buffer);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid JSON.';
    throw new RetikzCliError({
      code: RetikzCliErrorCode.Input,
      message,
      details: { diagnostics: [{ code: 'JSON_PARSE', message }], exitCode: 3 },
      cause: error,
    });
  }
};

/** 同目录内准备完整内容，再替换目标，写入失败不破坏原成品 */
const writeArtifact = async (output: string, content: string | Uint8Array): Promise<void> => {
  const temp = join(dirname(output), '.retikz-' + randomUUID() + '.tmp');
  try {
    await writeFile(temp, content, { flag: 'wx' });
    await rename(temp, output);
  } finally {
    await rm(temp, { force: true });
  }
};

const executeParsed = async (
  command: string,
  positionals: ReadonlyArray<string>,
  values: { output?: string; theme?: string; dpr?: string; bg?: string; path?: string; depth?: string },
  stdin: Readable,
): Promise<CommandResult> => {
  const source = positionals.at(0);
  const count = positionals.length;
  const { output, theme, dpr, bg } = values;
  const format = extname(output ?? '')
    .slice(1)
    .toLowerCase();

  if ((dpr !== undefined || bg !== undefined) && (command !== 'render' || format !== 'png')) {
    throw createArgumentError('--dpr and --bg require PNG output.');
  }

  const pixelRatio = dpr === undefined ? 1 : Number(dpr);
  if (!Number.isFinite(pixelRatio) || pixelRatio <= 0) {
    throw createArgumentError('--dpr must be positive and finite.');
  }

  if (command !== 'render' && (output !== undefined || theme !== undefined)) {
    throw createArgumentError(usage);
  }

  if ((values.path !== undefined || values.depth !== undefined) && (command !== 'schema' || count !== 2)) {
    throw createArgumentError('--path and --depth require schema <package> <name>.');
  }
  switch (command) {
    case 'doctor': {
      if (count !== 0) throw createArgumentError(usage);
      return { data: await inspectRuntime() };
    }
    case 'schema': {
      if (count > 2) throw createArgumentError(usage);
      if (values.depth !== undefined && !/^\d+$/.test(values.depth))
        throw createArgumentError('--depth must be a non-negative integer.');
      return {
        data: await describeSchema(source, positionals.at(1), {
          path: values.path,
          depth: values.depth === undefined ? undefined : Number(values.depth),
        }),
      };
    }
    case 'validate':
    case 'render': {
      if (count !== 1 || !source) throw createArgumentError(usage);
      if (command === 'render' && format !== 'svg' && format !== 'png') {
        throw createArgumentError(usage);
      }
      if (theme !== undefined && theme !== 'light' && theme !== 'dark') {
        throw createArgumentError('Expected --theme light|dark.');
      }

      const input = await readInput(source === '-' ? stdin : createReadStream(source));
      const { prepareDiagram, renderPng, renderPrepared } = await import('./core/index.js');
      const prepared = prepareDiagram(input, theme);
      const warnings = [...prepared.warnings];
      const result: CommandResult = {
        warnings,
        data: { theme: prepared.theme, measurer: prepared.measurer },
      };

      if (output) {
        let content: string | Uint8Array;
        if (format === 'png') {
          ({ content } = await renderPng(prepared, { dpr: pixelRatio, background: bg }));
        } else {
          const svg = renderPrepared(prepared);
          content = svg.content;
          warnings.push(...svg.warnings);
        }
        await writeArtifact(output, content);
        result.artifacts = [{ path: output, format, bytes: Buffer.byteLength(content) }];
      }

      return result;
    }
    default:
      throw createArgumentError(usage);
  }
};

/** 执行一次命令并写入调用方提供的流；只有 bin 设置进程退出码 */
export const run = async (argv: Array<string>, io: CommandIO): Promise<number> => {
  const raw = inspectRawArgs(argv);
  let json = raw.json;
  let command = raw.command;
  let exitCode = 0;
  let result: CommandResult = {};
  let errors: Array<Diagnostic> = [];

  try {
    let parsed;
    try {
      parsed = parseArgs({
        args: argv,
        allowPositionals: true,
        options: PARSE_OPTIONS,
      });
    } catch (error) {
      throw createArgumentError(error instanceof Error ? error.message : usage, error);
    }

    json = parsed.values.json === true;
    const [parsedCommand = '', ...positionals] = parsed.positionals;
    command = parsedCommand;
    if (parsed.values.help === true) {
      command = command || 'help';
      result = { data: { usage }, rawText: usage };
    } else {
      result = await executeParsed(command, positionals, parsed.values, io.stdin);
    }
  } catch (error) {
    if (isRetikzCliError(error)) {
      exitCode = error.details.exitCode ?? 1;
      if (error.details.diagnostics && error.details.diagnostics.length > 0) {
        errors = [...error.details.diagnostics];
      } else {
        errors = [{ code: error.details.receiptCode ?? error.code, message: error.message }];
      }
    } else {
      const ioError = error instanceof Error && 'syscall' in error;
      exitCode = ioError ? 5 : 1;
      const code = ioError ? 'FILE_IO' : 'INTERNAL';
      errors = [{ code, message: error instanceof Error ? error.message : String(error) }];
    }
  }

  const { warnings = [], artifacts = [], data, rawText } = result;
  if (json) {
    io.stdout(
      JSON.stringify({
        receiptVersion: 1,
        command,
        ok: exitCode === 0,
        errors,
        warnings,
        artifacts,
        data,
      }) + '\n',
    );
  } else {
    for (const item of [...errors, ...warnings]) {
      io.stderr([item.code, item.path, item.message].filter(Boolean).join(': ') + '\n');
    }
    if (exitCode === 0 && rawText !== undefined) {
      io.stdout(rawText + '\n');
    } else if (exitCode === 0 && command !== 'render') {
      io.stdout(JSON.stringify(data, null, 2) + '\n');
    }
  }

  return exitCode;
};
