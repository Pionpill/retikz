/** 表格只把输入数量作为规模，其余 fixture 条件用短标签跟随操作名 */
export const dataDimensions = (module: string, operation: string, size: string): Array<string> => {
  const [primary, ...conditions] = size.split(',');
  const [unit, rawCount] = primary.split('=');
  const count = Number(rawCount);
  const quantity = count >= 1000 && count % 1000 === 0 ? count / 1000 + 'k' : rawCount;
  const units: Record<string, string> = { rows: '行', fields: '字段', stages: '步', domain: '端点', values: '值' };
  const labels = conditions.map(condition => {
    const [key, value] = condition.split('=');
    switch (key) {
      case 'width':
        return value + '列';
      case 'bound':
        return '绑定' + value;
      case 'nested':
        return value === 'true' ? '嵌套' : '平键';
      case 'distinct':
        return value + '类';
      case 'groups':
        return value + '组';
      case 'samples':
        return value + '点/组';
      case 'tagged':
        return value === 'true' ? '有标记' : '无标记';
      case 'skewed':
        return value === 'true' ? '偏斜' : '均匀';
      default:
        return condition;
    }
  });
  return [module, [operation, ...labels].join(' · '), units[unit] ? quantity + units[unit] : primary];
};
