import type { Lang } from '@/i18n';

import type { PreviewFigureType } from '../types';

export type FigureGuideContent = {
  title: string;
  introduction: string;
  sections: Array<{ title: string; items: Array<string> }>;
};

export const figureGuideI18n: Record<Lang, Record<PreviewFigureType, FigureGuideContent>> = {
  zh: {
    flow: {
      title: '流程图说明',
      introduction: '形态表达 Entity 的角色，颜色表达 Docs 逻辑图中稳定的内容类别。',
      sections: [
        {
          title: '形态',
          items: [
            '六边形：参与方或服务',
            '圆角矩形：处理步骤',
            '圆形：事件',
            '胶囊：状态',
            '菱形：分支判断',
            '圆柱：资源',
            '椭圆：概念',
          ],
        },
        {
          title: '颜色',
          items: ['蓝色：重要逻辑', '橙色：数据、状态或 schema', '紫色：算法或复杂逻辑', '灰色：辅助或背景信息'],
        },
      ],
    },
    code: {
      title: '代码结构图说明',
      introduction: '右上角标签颜色区分代码实体类别，分区与连线表达字段契约和调用流向。',
      sections: [
        {
          title: '实体类别',
          items: [
            '蓝色（Type / Object）：数据结构、类型契约或对象快照',
            '绿色（Class / Instance）：类定义或运行期实例',
            '橙色（Function）：函数参数、逻辑体与返回值',
          ],
        },
        {
          title: '连线与标注',
          items: [
            '实线箭头：主输入输出或返回值传递',
            '虚线箭头：上下文、缓存依赖或子函数分派',
            '分区后缀 (part) 表示节选关键字段，(pseudo) 表示逻辑概要',
          ],
        },
      ],
    },
    illustration: {
      title: '示意图说明',
      introduction: '颜色用于区分同一张图里的角色类别，不表示 Retikz 的全局 API 语义。',
      sections: [
        {
          title: '阅读方式',
          items: [
            '先按颜色区分角色，再读节点文字和连线',
            '灰色通常表示辅助标注、参考线或背景信息',
            '具体颜色含义以当前图的标签和邻近正文为准',
          ],
        },
      ],
    },
  },
  en: {
    flow: {
      title: 'Flow guide',
      introduction: 'Shapes express Entity roles. Colors express stable content categories in Docs logic figures.',
      sections: [
        {
          title: 'Shapes',
          items: [
            'Hexagon: participant or service',
            'Rounded rectangle: activity',
            'Circle: event',
            'Capsule: state',
            'Diamond: gateway',
            'Cylinder: resource',
            'Ellipse: concept',
          ],
        },
        {
          title: 'Colors',
          items: [
            'Blue: important logic',
            'Orange: data, state, or schema',
            'Purple: algorithmic or complex logic',
            'Gray: secondary or background content',
          ],
        },
      ],
    },
    code: {
      title: 'Code structure guide',
      introduction:
        'Top-right badge colors distinguish code entity kinds; sections and connectors express field contracts and call flow.',
      sections: [
        {
          title: 'Entity kinds',
          items: [
            'Blue (Type / Object): data structure, type contract, or object snapshot',
            'Green (Class / Instance): class definition or runtime instance',
            'Orange (Function): function parameters, body logic, and return value',
          ],
        },
        {
          title: 'Connectors & annotations',
          items: [
            'Solid arrow: primary data flow or return value',
            'Dashed arrow: context, prepared dependency, or helper dispatch',
            'Section suffix (part) marks selected fields; (pseudo) marks summarized logic',
          ],
        },
      ],
    },
    illustration: {
      title: 'Illustration guide',
      introduction: 'Colors distinguish roles within this figure; they are not global Retikz API semantics.',
      sections: [
        {
          title: 'How to read it',
          items: [
            'Use color to separate roles, then read nodes and connectors',
            'Gray usually marks annotations, reference lines, or background context',
            'Read each color through the labels and nearby prose for this figure',
          ],
        },
      ],
    },
  },
};
