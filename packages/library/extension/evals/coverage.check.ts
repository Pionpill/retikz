import type { JsonValue } from '@retikz/foundation';
import { expect, it } from 'vitest';
import { ZodType, toJSONSchema } from 'zod';

import type { SchemaCoverageReport } from '../../../../scripts/evals';
import { inspectSchemaEvalCoverage, isJsonObject } from '../../../../scripts/evals';
import * as extension from '../src';
import { inheritedEvidence } from './inherited-evidence';
import { ribbon, suites } from './suites';

for (const suite of suites) {
  for (const item of suite.cases) {
    it(item.id, () => {
      const prompt = suite.prompt(item);
      expect(JSON.parse(prompt!.user)).toEqual({ schema: suite.contract, task: item.task });
      expect(suite.grade(item, JSON.stringify(item.expected))).toMatchObject({ success: true, diagnostics: [] });
      const contrast = item.counterexample?.expected ?? suite.cases.find(other => other.id !== item.id)!.expected;
      expect(suite.grade(item, JSON.stringify(contrast))).toMatchObject({ schemaValid: true, success: false });
    });
  }
}
it('requires distinct stable ids', () => {
  const ids = suites.flatMap(s => s.cases.map(c => c.id));
  expect(new Set(ids).size).toBe(ids.length);
});

// Every nested subject is tied to a concrete, scored path of the complete input.
// Wildcards select ordered array members; an object's branch must parse before it counts.
const nested: Record<string, Array<string>> = {
  PathClipCommandSchema: ['params.commands.*'],
  RibbonPathOptionsSchema: ['kindOptions'],
  BoundaryRibbonPathOptionsSchema: ['kindOptions'],
  CenterlineRibbonPathOptionsSchema: ['kindOptions'],
  RibbonWidthSchema: ['kindOptions.width'],
  FixedRibbonWidthSchema: ['kindOptions.width'],
  TaperRibbonWidthSchema: ['kindOptions.width'],
  StopsRibbonWidthSchema: ['kindOptions.width'],
  ProfileRibbonWidthSchema: ['kindOptions.width'],
  RibbonWidthStopSchema: ['kindOptions.width.stops.*'],
  RibbonWidthProfileNameSchema: ['kindOptions.width.name'],
  RibbonEndpointSchema: ['kindOptions.start', 'kindOptions.end'],
  RibbonCapSchema: ['kindOptions.start.cap', 'kindOptions.end.cap'],
  RibbonDirectionSchema: ['kindOptions.start.direction', 'kindOptions.end.direction'],
  RibbonSamplingSchema: ['kindOptions.sampling'],
  RibbonFixedSamplingSchema: ['kindOptions.sampling'],
  RibbonAdaptiveSamplingSchema: ['kindOptions.sampling'],
  RibbonLabelSchema: ['kindOptions.label', 'kindOptions.label.*'],
};
function select(value: JsonValue, path: Array<string>, prefix = '$'): Array<{ value: JsonValue; prefix: string }> {
  if (!path.length) return [{ value, prefix }];
  const [key, ...rest] = path;
  if (key === '*') return Array.isArray(value) ? value.flatMap((v, i) => select(v, rest, prefix + '[' + i + ']')) : [];
  return isJsonObject(value) && Object.hasOwn(value, key) ? select(value[key], rest, prefix + '.' + key) : [];
}
it('matches public schemas and registered parameter contracts to executable evidence', () => {
  const direct = new Set<ZodType>(suites.map(s => s.schema));
  const definitions = new Set<unknown>([
    ...extension.extensionShapeDefinitions,
    ...extension.extensionClipDefinitions,
    ...extension.extensionArrowDefinitions,
    ...extension.extensionRibbonCapDefinitions,
    ...extension.BUILTIN_RIBBON_WIDTH_PROFILES,
    extension.ribbonPathDefinition,
  ]);
  for (const [name, definition] of Object.entries(extension)) {
    if (name.endsWith('Definition') && typeof definition === 'object')
      expect(definitions.has(definition), name).toBe(true);
  }
  for (const d of extension.extensionShapeDefinitions) expect(direct.has(d.paramsSchema), d.name).toBe(true);
  for (const d of extension.extensionClipDefinitions) expect(direct.has(d.schema), d.kind).toBe(true);
  for (const d of extension.BUILTIN_RIBBON_WIDTH_PROFILES) expect(direct.has(d.paramsSchema!), d.name).toBe(true);
  for (const cap of extension.extensionRibbonCapDefinitions) {
    const refs = ribbon.cases
      .flatMap(c => ['kindOptions.start.cap', 'kindOptions.end.cap'].flatMap(p => select(c.expected, p.split('.'))))
      .map(r => r.value)
      .filter(isJsonObject)
      .filter(v => v.name === cap.name);
    expect(refs.length, cap.name).toBeGreaterThan(0);
    for (const ref of refs) expect(cap.paramsSchema.safeParse(ref.params ?? {}).success).toBe(true);
    if (!direct.has(cap.paramsSchema)) {
      const contract = toJSONSchema(cap.paramsSchema, { io: 'input' });
      expect(contract.properties, cap.name).toEqual({});
      expect(contract.additionalProperties, cap.name).toBe(false);
    }
  }
  const evidence = inheritedEvidence();
  const slices: Array<{ name: string; schema: ZodType; report: SchemaCoverageReport }> = [];
  for (const [name, schema] of Object.entries(extension)) {
    if (!(schema instanceof ZodType) || direct.has(schema)) continue;
    const paths = nested[name];
    expect(paths, name).toBeDefined();
    const owner = name === 'PathClipCommandSchema' ? suites.find(s => s.schema === extension.PathClipSchema)! : ribbon;
    const samples = owner.cases.flatMap(item => {
      const score = owner.grade(item, JSON.stringify(item.expected));
      expect(score.success, item.id).toBe(true);
      return paths
        .flatMap(path => select(item.expected, path.split('.')))
        .filter(({ value }) => schema.safeParse(value).success)
        .map(({ value, prefix }) => {
          const checks = score.checks
            .filter(c => c.path === prefix || c.path.startsWith(prefix + '.') || c.path.startsWith(prefix + '['))
            .map(c => ({ ...c, path: '$' + c.path.slice(prefix.length) }));
          return { id: item.id + '@' + prefix, task: item.task, expected: value, score: { ...score, checks } };
        })
        .filter(sample => sample.score.checks.some(c => c.kind === 'value' && c.passed));
    });
    expect(samples.length, name).toBeGreaterThan(0);
    const contract = toJSONSchema(schema, { io: 'input', reused: 'ref' });
    const scores = new Map(samples.map(sample => [sample.id, sample.score]));
    const report = inspectSchemaEvalCoverage(contract, samples, item => scores.get(item.id)!);
    evidence.index(schema, report);
    slices.push({ name, schema, report });
  }
  for (const { name, schema, report } of slices) {
    evidence.link(schema, report);
    expect(
      report.entries.filter(e => e.status === 'gap').map(e => e.path + ' ' + e.pointer),
      name,
    ).toEqual([]);
  }
});

const { link: shareInherited } = inheritedEvidence();
for (const suite of suites) {
  it(suite.cases[0].id + ' — every property and union branch is scored', () => {
    const report = inspectSchemaEvalCoverage(suite.contract, suite.cases, suite.grade);
    if (suite === ribbon || suite.schema === extension.CompoundClipSchema) shareInherited(suite.schema, report);
    if (suite === ribbon) {
      // A never property cannot have a value witness. Bind its omission to the
      // actual union arm, and check that adding an otherwise valid value fails.
      const branches = suite.contract.anyOf!;
      for (const [index, branch] of extension.RibbonPathSchema.options.entries()) {
        const pointer = branches[index].$ref;
        for (const [field, value] of [
          ['label', { text: 'wrong host' }],
          [
            'children',
            [
              { type: 'step', kind: 'move', to: [0, 0] },
              { type: 'step', kind: 'line', to: [1, 1] },
            ],
          ],
        ] as const) {
          const entry = report.entries.find(
            e => e.kind === 'property' && e.pointer === pointer + '/properties/' + field,
          );
          if (!entry || entry.status !== 'gap') continue;
          const item = suite.cases.find(c => c.mustOmit?.includes(field) && branch.safeParse(c.expected).success);
          expect(item, entry.pointer).toBeDefined();
          if (!item || !isJsonObject(item.expected)) continue;
          const path = '$.' + field;
          expect(suite.grade(item, JSON.stringify(item.expected)).checks).toContainEqual(
            expect.objectContaining({ path, kind: 'selection', passed: true }),
          );
          expect(suite.grade(item, JSON.stringify({ ...item.expected, [field]: value })).schemaValid).toBe(false);
          entry.status = 'direct';
          entry.witnesses = [{ caseId: item.id, inputPath: path, assertionPaths: [path] }];
        }
      }
    }
    expect(report.entries.filter(e => e.status === 'gap').map(e => e.path + ' ' + e.kind + ' ' + e.pointer)).toEqual(
      [],
    );
  });
}
