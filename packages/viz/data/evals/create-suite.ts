import { toJSONSchema } from 'zod';
import type { input, ZodType } from 'zod';

import { buildSchemaEvalPrompt, gradeSchemaAnswer } from '../../../../scripts/evals';
import type { SchemaEvalCase } from '../../../../scripts/evals';

/** 配对题以另一份结构合法的答案检查相反意图 */
export type DataEvalCase<T> = SchemaEvalCase<T> & { contrastId?: string };

/** 根据真实输入生成提示，以原始 JSON 检查字段选择和赋值 */
export const createDataEvalSuite = <TSchema extends ZodType>(
  schema: TSchema,
  cases: Array<DataEvalCase<NoInfer<input<TSchema>>>>,
) => {
  const contract = toJSONSchema(schema, { io: 'input', reused: 'ref' });
  const grade = (item: DataEvalCase<input<TSchema>>, answer: string) =>
    gradeSchemaAnswer(item, answer, {
      validate(value) {
        const parsed = schema.safeParse(value);
        return parsed.success ? [] : parsed.error.issues.map(issue => issue.path.join('.') + ': ' + issue.message);
      },
      project: value => value,
      isDiscriminator: path => /\.(type|kind|op|mode)$/.test(path),
    });
  return {
    schema,
    cases,
    contract,
    grade,
    prompt: (item: DataEvalCase<input<TSchema>>) =>
      buildSchemaEvalPrompt(
        contract,
        item,
        '只输出完整契约中的一个 JSON 值。保留指定的表达和顺序，未要求的可选配置保持省略。',
      ),
  };
};
