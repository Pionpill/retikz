import { BoundaryLabelSchema, CoordinateSchema, NodeSchema, PathSchema, ScopeSchema, SceneSchema } from '@retikz/core';
import type { JsonValue } from '@retikz/foundation';
import { toJSONSchema } from 'zod';
import type { ZodType } from 'zod';

import { inspectSchemaEvalCoverage, isJsonObject } from '../../../../scripts/evals';
import type {
  SchemaCoverageReport,
  SchemaCoverageEntry,
  SchemaEvalCase,
  SchemaEvalScore,
} from '../../../../scripts/evals';
import { suite as label } from '../../../kernel/core/evals/boundary-label/suite';
import { suite as coordinate } from '../../../kernel/core/evals/coordinate/suite';
import { exportNodeEvalContract, gradeNodeAnswer, nodeEvalCases } from '../../../kernel/core/evals/node/suite';
import { suite as path } from '../../../kernel/core/evals/path/suite';
import { suite as scene } from '../../../kernel/core/evals/scene/suite';
import { suite as scope } from '../../../kernel/core/evals/scope/suite';
import { suites as extensionSuites } from './suites';

// Zod identity and the remaining pointer distinguish same-looking fields and union arms.
const ids = new WeakMap<object, string>();
let nextId = 0;
function evidenceKeys(schema: ZodType) {
  const annotated: JsonValue = JSON.parse(
    JSON.stringify(
      toJSONSchema(schema, {
        io: 'input',
        reused: 'ref',
        override: ({ zodSchema, jsonSchema }) => {
          if (!ids.has(zodSchema)) ids.set(zodSchema, String(++nextId));
          jsonSchema.$comment = ids.get(zodSchema);
        },
      }),
    ),
  );
  return (entry: SchemaCoverageEntry) => {
    const keys: Array<string> = [];
    const parts = entry.pointer.split('/').slice(1);
    let node: JsonValue = annotated;
    for (let i = 0; i <= parts.length; i++) {
      if (isJsonObject(node)) {
        const ref =
          typeof node.$ref === 'string' && isJsonObject(annotated) && isJsonObject(annotated.$defs)
            ? annotated.$defs[node.$ref.split('/').at(-1)!]
            : undefined;
        const id = node.$comment ?? (isJsonObject(ref) ? ref.$comment : undefined);
        const tail = parts.slice(i);
        if (typeof id === 'string' && !tail.includes('$defs') && !(entry.kind === 'branch' && tail.length === 0)) {
          keys.push([entry.kind, entry.kind === 'property' ? parts.at(-1) : '', id, ...tail].join(':'));
        }
      }
      if (i === parts.length) break;
      const part = parts[i];
      node = Array.isArray(node) ? node[Number(part)] : isJsonObject(node) ? node[part] : null;
    }
    return keys;
  };
}
export function inheritedEvidence() {
  const evidence = new Map<string, SchemaCoverageEntry['witnesses']>();
  function index(schema: ZodType, report: SchemaCoverageReport) {
    const keys = evidenceKeys(schema);
    for (const entry of report.entries.filter(e => e.status === 'direct')) {
      const witnesses = entry.witnesses.filter(w => w.assertionPaths.length);
      if (witnesses.length) for (const key of keys(entry)) evidence.set(key, witnesses);
    }
  }
  function collect<T>(
    schema: ZodType,
    suite: {
      contract: object;
      cases: Array<SchemaEvalCase<T>>;
      grade: (item: SchemaEvalCase<T>, answer: string) => SchemaEvalScore;
    },
  ) {
    const eligible = suite.cases.filter(item => item.diagnostic === undefined);
    index(
      schema,
      inspectSchemaEvalCoverage(suite.contract, eligible, (item, answer) => {
        const score = suite.grade(item, answer);
        if (!score.success) throw new Error('Invalid coverage witness: ' + item.id);
        return score;
      }),
    );
  }
  collect(PathSchema, path);
  collect(BoundaryLabelSchema, label);
  collect(CoordinateSchema, coordinate);
  collect(ScopeSchema, scope);
  collect(SceneSchema, scene);
  collect(NodeSchema, { contract: exportNodeEvalContract(), cases: nodeEvalCases, grade: gradeNodeAnswer });
  // Nested subjects may reuse a field exercised by another Extension host.
  // Build this index before any check runs, so filtering or test order cannot change coverage.
  for (const suite of extensionSuites) collect(suite.schema, suite);
  function link(schema: ZodType, report: SchemaCoverageReport) {
    const keys = evidenceKeys(schema);
    for (const entry of report.entries.filter(e => e.status === 'gap')) {
      for (const key of keys(entry)) {
        const found = evidence.get(key);
        if (found) {
          entry.status = 'shared';
          entry.witnesses = found;
          break;
        }
      }
    }
  }
  return { index, link };
}
