import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

import { SceneReconciler } from '@retikz/reconciler';
import { assert, expect, onTestFinished, test, vi } from 'vitest';

import {
  isRetikzCliError,
  prepareDiagram,
  renderPng,
  renderPrepared,
  renderSvg,
  RetikzCliError,
  RetikzCliErrorCode,
} from '../src/index.js';
import { run } from '../src/run.js';

const fixture = fileURLToPath(new URL('./fixtures/kernel.json', import.meta.url));
const json = await readFile(fixture, 'utf8');
const ir = JSON.parse(json);

const cli = async (args: Array<string>, status = 0, input?: string) => {
  let stdout = '';
  const code = await run([...args, '--json'], {
    stdin: Readable.from(input ? [input] : []),
    stdout: text => {
      stdout += text;
    },
    stderr: assert.fail,
  });
  expect(code, stdout.slice(0, 500)).toBe(status);
  const receipt = JSON.parse(stdout);
  assert.strictEqual(receipt.receiptVersion, 1);
  assert.strictEqual(receipt.ok, status === 0);
  return receipt;
};

test('doctor advertises delivered formats and CLI version; schema uses resolvable recursive references', async () => {
  const doctor = (await cli(['doctor'])).data;
  expect(doctor.png).toBe(doctor.nativeCanvas);
  assert.deepEqual(doctor.formats, doctor.png ? ['svg', 'png'] : ['svg']);
  const canvas = await import('@napi-rs/canvas').catch(() => undefined);
  assert.strictEqual(doctor.measurer, canvas ? 'canvas' : 'fallback');
  assert.strictEqual(prepareDiagram(ir).measurer, doctor.measurer);
  expect(doctor.versions['@retikz/cli']).toMatch(/^\d+\.\d+\.\d+/);
  expect(doctor.versions['@retikz/render']).toMatch(/^\d+\.\d+\.\d+/);
  expect((await cli(['schema'])).data.packages.map((pkg: { name: string }) => pkg.name)).toEqual(['core']);
  const catalog = (await cli(['schema', 'core'])).data;
  expect(catalog.version).toBe(doctor.versions['@retikz/core']);
  expect(catalog.schemas.map((entry: { name: string }) => entry.name)).toEqual([
    'coordinate',
    'node',
    'path',
    'scene',
    'scope',
  ]);
  for (const { name, description } of catalog.schemas) {
    const detail = (await cli(['schema', 'core', name])).data;
    expect(detail.description).toBe(description);
    const type = detail.schema.properties.type;
    const definition = type.$ref ? detail.schema.$defs[type.$ref.split('/').at(-1)] : type;
    expect(definition.const ?? definition.enum?.[0]).toBe(name);
  }
  expect(doctor.packages).toEqual(['core']);

  const { schema } = (await cli(['schema', 'core', 'scene', '--depth', '0'])).data;
  assert.ok(schema.properties.children);
  assert.ok(Object.keys(schema.$defs).length);
  const refs = [...JSON.stringify(schema).matchAll(/"\$ref":"([^"]+)"/g)];
  assert.ok(refs.length > 0);
  for (const [, ref] of refs) {
    assert.ok(ref.startsWith('#'));
    assert.ok(
      ref
        .slice(1)
        .split('/')
        .slice(1)
        .reduce((obj, key) => obj[key], schema),
    );
  }

  expect((await cli(['schema', 'flow'], 2)).errors[0].code).toBe('UNKNOWN_PACKAGE');
  for (const name of ['nodes', 'Node', 'toString', '../node']) {
    const unknownSchema = await cli(['schema', 'core', name], 2);
    expect(unknownSchema.errors[0].code).toBe('UNKNOWN_SCHEMA');
    expect(unknownSchema.errors[0].message).toContain('@retikz/core');
  }
  await cli(['schema', 'toString'], 2);
});

test('schema path selects author fields and depth counts visible property levels', async () => {
  const node = ['schema', 'core', 'node'];
  const query = async (...args: Array<string>) => (await cli([...node, ...args])).data.schema;
  const root = await query();
  expect(root.properties.style.type).toBe('object');
  expect(root.properties.style.properties).toBeUndefined();
  expect(root.$defs).toBeUndefined();
  const style = await query('--path', 'style');
  expect(style.properties.font.properties).toBeUndefined();
  const font = await query('--path', 'style.font');
  expect((await query('--path', 'style', '--depth', '2')).properties.font).toEqual(font);
  expect(font.properties.weight.anyOf).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'number' })]));
  const full = await query('--path', 'style.font', '--depth', '0');
  expect(full.properties.family).toBeDefined();
  expect(full.$defs[full.properties.family.$ref.split('/').at(-1)]).toBeDefined();
  for (const path of ['style.missing', 'style..font', 'constructor']) await cli([...node, '--path', path], 2);
  for (const depth of ['-1', '1.5', '', 'abc']) await cli([...node, '--depth', depth], 2);
  await cli(['schema', 'core', '--path', 'style'], 2);
  await cli(['doctor', '--depth', '1'], 2);
});

test('stdin, file and programmatic SVG agree; IR failure preserves the previous file', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'retikz-m1-'));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));
  const output = join(directory, 'example.svg');

  assert.deepEqual(await cli(['validate', fixture]), await cli(['validate', '-'], 0, json));
  const receipt = await cli(['render', '-', '-o', output], 0, json);
  const svg = await readFile(output, 'utf8');
  assert.strictEqual(svg, renderSvg(ir));
  assert.match(svg, /xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.strictEqual((svg.match(/xmlns=/g) ?? []).length, 1);
  for (const node of ir.children) assert.ok(svg.includes(node.text));
  assert.deepEqual(receipt.artifacts, [{ path: output, format: 'svg', bytes: Buffer.byteLength(svg) }]);

  const invalid = structuredClone(ir);
  invalid.children[0].position[1] = 'bad';
  const failure = await cli(['render', '-', '-o', output], 3, JSON.stringify(invalid));
  assert.strictEqual(failure.errors[0].path, '/children/0/position/1');
  assert.deepEqual(failure.artifacts, []);
  assert.strictEqual(await readFile(output, 'utf8'), svg);
  await cli(['render', fixture, '-o', join(directory, 'absent', 'out.svg')], 5);
});

test('union schema errors preserve exact field paths without cross-branch leakage', async () => {
  const badText = await cli(
    ['validate', '-'],
    3,
    JSON.stringify({ type: 'scene', version: 1, children: [{ type: 'node', text: 123 }] }),
  );
  expect(badText.errors).toEqual([
    expect.objectContaining({
      code: 'IR_SCHEMA',
      path: '/children/0/text',
    }),
  ]);

  const badId = await cli(
    ['validate', '-'],
    3,
    JSON.stringify({ type: 'scene', version: 1, children: [{ type: 'node', id: 123 }] }),
  );
  expect(badId.errors).toEqual([
    expect.objectContaining({
      code: 'IR_TYPE',
      path: '/children/0/id',
    }),
  ]);

  const multiField = await cli(
    ['validate', '-'],
    3,
    JSON.stringify({
      type: 'scene',
      version: 1,
      children: [{ type: 'node', position: [0, 'bad'], style: { fill: 123 } }],
    }),
  );
  expect(multiField.errors.map((item: { path?: string }) => item.path)).toEqual([
    '/children/0/position/1',
    '/children/0/style/fill',
  ]);

  const unknownKey = await cli(
    ['validate', '-'],
    3,
    JSON.stringify({
      type: 'scene',
      version: 1,
      children: [{ type: 'node', id: 'a', clip: { kind: 'no-such-clip' } }],
    }),
  );
  expect(unknownKey.errors).toHaveLength(1);
  expect(unknownKey.errors[0].path).toBe('/children/0');
  expect(unknownKey.errors[0].message).toContain('clip');
});

test('known compile, provider, and warning diagnostics are distinct from usage, JSON and I/O errors', async () => {
  const input = structuredClone(ir);
  input.children[1].id = input.children[0].id;
  const warning = (await cli(['validate', '-'], 0, JSON.stringify(input))).warnings[0];
  assert.strictEqual(warning.path, '/children/1/id');
  assert.strictEqual(warning.code, 'DUPLICATE_NODE_ID');

  input.theme = { name: 'no-such-theme' };
  const themeError = (await cli(['validate', '-'], 3, JSON.stringify(input))).errors[0];
  expect(themeError.code).toBe('CORE_RESOLVE_ERROR');
  expect(themeError).not.toHaveProperty('path');

  const badShape = await cli(
    ['validate', '-'],
    3,
    JSON.stringify({ type: 'scene', version: 1, children: [{ type: 'node', id: 'a', shape: 'no-such-shape' }] }),
  );
  expect(badShape.errors[0].code).toBe('CORE_PROVIDER_ERROR');

  const badArrow = await cli(
    ['validate', '-'],
    3,
    JSON.stringify({
      type: 'scene',
      version: 1,
      children: [
        {
          type: 'path',
          arrow: { end: { shape: 'no-such-arrow' } },
          children: [
            { type: 'step', kind: 'move', to: [0, 0] },
            { type: 'step', kind: 'line', to: [10, 0] },
          ],
        },
      ],
    }),
  );
  expect(badArrow.errors[0].code).toBe('CORE_PROVIDER_ERROR');

  assert.strictEqual((await cli(['validate', '-'], 3, '{')).errors[0].code, 'JSON_PARSE');
  await cli(['validate', fixture, '-o', 'invalid.svg'], 2);
  await cli(['validate', fixture + '.missing'], 5);
});

test('leading --json works, option values do not enable JSON mode, and --theme keeps IR dark mode unless overridden', async () => {
  let stdout = '';
  let stderr = '';
  const leadingJson = await run(['--json', 'doctor'], {
    stdin: Readable.from([]),
    stdout: text => {
      stdout += text;
    },
    stderr: text => {
      stderr += text;
    },
  });
  expect(leadingJson).toBe(0);
  expect(stderr).toBe('');
  const doctorReceipt = JSON.parse(stdout);
  expect(doctorReceipt.command).toBe('doctor');
  expect(doctorReceipt.ok).toBe(true);

  stdout = '';
  stderr = '';
  const optionValueJson = await run(['render', fixture, '-o', '--json'], {
    stdin: Readable.from([]),
    stdout: text => {
      stdout += text;
    },
    stderr: text => {
      stderr += text;
    },
  });
  expect(optionValueJson).toBe(2);
  expect(stdout).toBe('');
  expect(stderr).toContain('ARGUMENT');

  const directory = await mkdtemp(join(tmpdir(), 'retikz-theme-'));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));
  const darkIr = JSON.stringify({ ...ir, theme: { mode: 'dark' } });
  const kept = await cli(['render', '-', '-o', join(directory, 'kept.svg')], 0, darkIr);
  expect(kept.data.theme).toBe('dark');
  const overridden = await cli(['render', '-', '-o', join(directory, 'light.svg'), '--theme', 'light'], 0, darkIr);
  expect(overridden.data.theme).toBe('light');
  await cli(['render', '-', '-o', join(directory, 'auto.svg'), '--theme', 'auto'], 2, darkIr);
});

test("validate and render preserve the compiler's structured field location", async () => {
  const directory = await mkdtemp(join(tmpdir(), 'retikz-location-'));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));
  const source = JSON.stringify({ ...ir, children: [{ type: 'node', style: { fill: 0.5 } }] });
  const validation = await cli(['validate', '-'], 3, source);
  expect(validation.errors[0]).toMatchObject({
    code: 'CORE_COLOR_ERROR',
    path: '/children/0/style/fill',
  });
  const render = await cli(['render', '-', '-o', join(directory, 'diagram.svg')], 3, source);
  expect(render.errors).toEqual(validation.errors);
  expect(render.artifacts).toEqual([]);
});

test('programmatic API throws unified RetikzCliError and captures SVG animation warnings without console.warn', async () => {
  onTestFinished(() => {
    vi.restoreAllMocks();
  });

  try {
    renderSvg({ type: 'scene', version: 1, children: [{ type: 'node', text: 123 }] });
    assert.fail('Expected renderSvg to throw');
  } catch (error) {
    expect(isRetikzCliError(error)).toBe(true);
    expect(error).toBeInstanceOf(RetikzCliError);
    if (isRetikzCliError(error)) {
      expect(error.code).toBe(RetikzCliErrorCode.Input);
      expect(error.details.diagnostics?.[0]?.path).toBe('/children/0/text');
    }
  }

  const prepared = prepareDiagram(ir);
  await expect(renderPng(prepared, { dpr: 0 })).rejects.toMatchObject({
    code: RetikzCliErrorCode.PngOption,
  });
  await expect(renderPng(prepared, { background: '   ' })).rejects.toMatchObject({
    code: RetikzCliErrorCode.PngOption,
  });

  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const animatedIr = {
    type: 'scene',
    version: 1,
    children: [
      {
        type: 'path',
        id: 'p1',
        style: { stroke: 'none', fill: '#000000' },
        animations: [
          {
            property: 'pathDraw',
            duration: 300,
            keyframes: [
              { at: 0, value: 0 },
              { at: 1, value: 1 },
            ],
          },
        ],
        children: [
          { type: 'step', kind: 'move', to: [0, 0] },
          { type: 'step', kind: 'line', to: [20, 0] },
        ],
      },
    ],
  };
  const rendered = renderPrepared(prepareDiagram(animatedIr));
  expect(warnSpy).not.toHaveBeenCalled();
  expect(rendered.warnings).toEqual([
    expect.objectContaining({
      code: 'SVG_ANIMATION_WARN',
    }),
  ]);

  const directory = await mkdtemp(join(tmpdir(), 'retikz-anim-warn-'));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));
  const animReceipt = await cli(['render', '-', '-o', join(directory, 'anim.svg')], 0, JSON.stringify(animatedIr));
  expect(warnSpy).not.toHaveBeenCalled();
  expect(animReceipt.warnings).toEqual(
    expect.arrayContaining([expect.objectContaining({ code: 'SVG_ANIMATION_WARN' })]),
  );
});

test('PNG rendering preserves scene dimensions, scales pixels, and keeps old output on failure', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'retikz-png-'));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));
  const output = join(directory, 'bitmap.png');
  const args = ['render', '-', '-o', output];
  const canvas = await import('@napi-rs/canvas').catch(() => undefined);
  expect((await cli(['doctor'])).data.png).toBe(!!canvas);
  if (!canvas) {
    expect((await cli(args, 4, json)).errors[0].code).toBe('CANVAS_UNAVAILABLE');
    return;
  }

  const sample = { ...ir, children: [{ type: 'node', text: 'PNG', style: { fill: '#ff0000' } }] };
  const prepared = prepareDiagram(sample);
  const { width, height } = prepared.scene.layout;
  const receipt = await cli([...args, '--dpr', '2', '--bg', '#123456'], 0, JSON.stringify(sample));
  const bytes = await readFile(output);
  expect(receipt.artifacts).toEqual([{ path: output, format: 'png', bytes: bytes.length }]);
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  const image = await canvas.loadImage(bytes);
  expect([image.width, image.height]).toEqual([Math.ceil(2 * width), Math.ceil(2 * height)]);
  const ctx = canvas.createCanvas(image.width, image.height).getContext('2d');
  ctx.drawImage(image, 0, 0);
  expect([...ctx.getImageData(0, 0, 1, 1).data]).toEqual([18, 52, 86, 255]);
  expect(
    ctx
      .getImageData(0, 0, image.width, image.height)
      .data.some((v, i, pixels) => i % 4 === 0 && v === 255 && pixels[i + 1] === 0 && pixels[i + 2] === 0),
  ).toBe(true);

  const transparent = await renderPng(prepared);
  const base = await canvas.loadImage(transparent.content);
  expect([base.width, base.height]).toEqual([Math.ceil(width), Math.ceil(height)]);
  ctx.clearRect(0, 0, image.width, image.height);
  ctx.drawImage(base, 0, 0);
  expect(ctx.getImageData(0, 0, 1, 1).data[3]).toBe(0);
  await cli([...args, '--dpr', '0'], 2, json);
  await cli([...args, '--dpr', '1000000'], 2, json);
  expect(await readFile(output)).toEqual(bytes);
});

test('real render command mounts once; rendering a prepared Scene does not mount again', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'retikz-compile-'));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));
  onTestFinished(() => {
    vi.restoreAllMocks();
  });
  const mount = vi.spyOn(SceneReconciler.prototype, 'mount');
  const dispose = vi.spyOn(SceneReconciler.prototype, 'dispose');
  let stdout = '';
  const io: Parameters<typeof run>[1] = {
    stdin: Readable.from([json]),
    stdout: text => {
      stdout += text;
    },
    stderr: assert.fail,
  };
  assert.strictEqual(await run(['render', '-', '-o', join(directory, 'out.svg'), '--theme', 'dark', '--json'], io), 0);
  assert.strictEqual(JSON.parse(stdout).data.theme, 'dark');
  expect(mount).toHaveBeenCalledTimes(1);
  const prepared = prepareDiagram(ir);
  assert.ok(renderPrepared(prepared).content.includes(ir.children[0].text));
  expect(mount).toHaveBeenCalledTimes(2);
  expect(dispose).toHaveBeenCalledTimes(2);
  mount.mockImplementation(() => {
    throw new Error('internal failure');
  });
  stdout = '';
  assert.strictEqual(await run(['validate', fixture, '--json'], io), 1);
  assert.strictEqual(JSON.parse(stdout).errors[0].code, 'INTERNAL');
  expect(dispose).toHaveBeenCalledTimes(3);
});

test('help option prints usage with exit code 0 and core skill examples validate and render cleanly', async () => {
  let stdout = '';
  let stderr = '';
  const plainHelp = await run(['--help'], {
    stdin: Readable.from([]),
    stdout: text => {
      stdout += text;
    },
    stderr: text => {
      stderr += text;
    },
  });
  expect(plainHelp).toBe(0);
  expect(stderr).toBe('');
  expect(stdout).toContain('Usage: retikz');

  const jsonHelp = await cli(['-h'], 0);
  expect(jsonHelp.command).toBe('help');
  expect(jsonHelp.data.usage).toContain('Usage: retikz');

  const examplesDir = fileURLToPath(new URL('../../../kernel/core/skills/retikz-core/examples', import.meta.url));
  const exampleFiles = (await readdir(examplesDir)).filter(file => file.endsWith('.json')).sort();
  expect(exampleFiles).toEqual(['path-steps.json', 'showcase.json']);

  const directory = await mkdtemp(join(tmpdir(), 'retikz-core-examples-'));
  onTestFinished(() => rm(directory, { recursive: true, force: true }));

  const generator = join(examplesDir, '..', 'scripts', 'generate-scene.js');
  execFileSync(process.execPath, [generator], { cwd: directory });
  const generated = join(directory, 'scene.json');
  const source = await readFile(generated, 'utf8');
  expect(source).toBe(JSON.stringify(JSON.parse(source)));
  expect((await cli(['validate', generated], 0)).warnings).toEqual([]);
  const generatedSvg = join(directory, 'scene.svg');
  await cli(['render', generated, '-o', generatedSvg], 0);
  const diagram = await readFile(generatedSvg, 'utf8');
  expect(diagram).toContain('Router');
  expect(diagram).toContain('Archive');

  for (const file of exampleFiles) {
    const examplePath = join(examplesDir, file);
    const validated = await cli(['validate', examplePath], 0);
    expect(validated.warnings, file).toEqual([]);

    const output = join(directory, file.replace(/\.json$/, '.svg'));
    const rendered = await cli(['render', examplePath, '-o', output], 0);
    expect(rendered.warnings, file).toEqual([]);
    const svg = await readFile(output, 'utf8');
    expect(svg, file).toContain('<svg');
    if (file === 'path-steps.json') {
      expect(svg).toContain('<path');
    } else if (file === 'showcase.json') {
      expect(svg).toContain('Client');
      expect(svg).toContain('Gateway');
      expect(svg).toContain('Service');
    }
  }
});

test('renderPng maps missing-peer to CanvasUnavailable and wraps unexpected render errors with cause', async () => {
  vi.resetModules();
  const { RetikzError } = await import('@retikz/foundation');
  const missingPeerCause = new RetikzError({
    code: 'RENDER_CANVAS_NODE_ERROR',
    message: 'missing @napi-rs/canvas',
    details: { reason: 'missing-peer', peer: '@napi-rs/canvas' },
  });
  const unexpectedCause = new RetikzError({
    code: 'RENDER_CANVAS_NODE_ERROR',
    message: 'encode failed',
    details: { reason: 'encode-failed' },
  });
  const renderSceneToImageMock = vi.fn().mockRejectedValueOnce(missingPeerCause).mockRejectedValueOnce(unexpectedCause);

  vi.doMock('@retikz/render/canvas-node', () => ({
    renderSceneToImage: renderSceneToImageMock,
  }));
  onTestFinished(() => {
    vi.doUnmock('@retikz/render/canvas-node');
    vi.resetModules();
  });

  const isolated = await import('../src/core/render.js');
  const isolatedError = await import('../src/core/error.js');
  const prepared = prepareDiagram(ir);

  try {
    await isolated.renderPng(prepared);
    assert.fail('Expected renderPng to reject with CanvasUnavailable');
  } catch (error) {
    expect(isolatedError.isRetikzCliError(error)).toBe(true);
    if (isolatedError.isRetikzCliError(error)) {
      expect(error.code).toBe(isolatedError.RetikzCliErrorCode.CanvasUnavailable);
      expect(error.details).toMatchObject({ exitCode: 4, receiptCode: 'CANVAS_UNAVAILABLE' });
      expect(error.cause).toBe(missingPeerCause);
    }
  }

  try {
    await isolated.renderPng(prepared);
    assert.fail('Expected renderPng to wrap unexpected render error');
  } catch (error) {
    expect(isolatedError.isRetikzCliError(error)).toBe(true);
    if (isolatedError.isRetikzCliError(error)) {
      expect(error.code).toBe(isolatedError.RetikzCliErrorCode.Default);
      expect(error.details).toMatchObject({ exitCode: 1, receiptCode: 'INTERNAL' });
      expect(error.cause).toBe(unexpectedCause);
    }
  }
});

test('describeSchema reports INTERNAL for malformed catalog entries or missing schema exports and preserves cause', async () => {
  const actualFs = await import('node:fs');
  let manifestPayload = '';

  vi.resetModules();
  vi.doMock('node:fs', () => ({
    ...actualFs,
    readFileSync: (filePath: Parameters<typeof actualFs.readFileSync>[0], options?: unknown) => {
      if (typeof filePath === 'string' && filePath.endsWith('manifest.json')) {
        return manifestPayload;
      }
      return actualFs.readFileSync(filePath, options as Parameters<typeof actualFs.readFileSync>[1]);
    },
  }));
  onTestFinished(() => {
    vi.doUnmock('node:fs');
    vi.resetModules();
  });

  const isolatedRegistry = await import('../src/core/registry.js');
  const isolatedError = await import('../src/core/error.js');

  manifestPayload = JSON.stringify({ components: { broken: { schema: 'NodeSchema' } } });
  await expect(isolatedRegistry.describeSchema('core')).rejects.toMatchObject({
    code: isolatedError.RetikzCliErrorCode.Metadata,
    details: { exitCode: 1, receiptCode: 'INTERNAL' },
  });

  manifestPayload = JSON.stringify({
    components: { missing: { description: 'Missing export', schema: 'NoSuchSchemaExport' } },
  });
  await expect(isolatedRegistry.describeSchema('core', 'missing')).rejects.toMatchObject({
    code: isolatedError.RetikzCliErrorCode.Metadata,
    details: { exitCode: 1, receiptCode: 'INTERNAL' },
  });

  manifestPayload = '{invalid-json';
  try {
    await isolatedRegistry.describeSchema('core');
    assert.fail('Expected malformed JSON manifest to reject');
  } catch (error) {
    expect(isolatedError.isRetikzCliError(error)).toBe(true);
    if (isolatedError.isRetikzCliError(error)) {
      expect(error.details).toMatchObject({ exitCode: 1, receiptCode: 'INTERNAL' });
      expect(error.cause).toBeInstanceOf(SyntaxError);
    }
  }
});
