import { DataTransformDeclarationSchema } from '../../../src';
import { checkDataSuite } from '../../check-suite';
import { createDataEvalSuite } from '../../create-suite';
import { suite as transformSuite } from '../../transform/suite';
import { suite } from '../suite';

// 包装不改变 operation 的含义。复用实际操作答案验证所有嵌套分支，不重复加入模型采样题库
const wrappedOperations = transformSuite.cases.map(({ id, task, expected }) => ({
  id: 'wrapped-' + id,
  task: '声明一个继承执行设置的操作。' + task,
  expected: { operation: expected },
}));
checkDataSuite(
  'transform-declaration',
  createDataEvalSuite(DataTransformDeclarationSchema, [...suite.cases, ...wrappedOperations]),
);
