import {
  contourShapeDefinition,
  crossShapeDefinition,
  sectorShapeDefinition,
  starShapeDefinition,
  trapezoidShapeDefinition,
  parallelogramShapeDefinition,
  hexagonShapeDefinition,
  cylinderShapeDefinition,
} from '../src';
import { subject } from './subject';

const contour = subject(contourShapeDefinition.paramsSchema, [
  {
    id: 'contour-1',
    task: '依次取 (0,0)、(8,0)、(2,5)，倒圆 1。',
    expected: {
      points: [
        [0, 0],
        [8, 0],
        [2, 5],
      ],
      cornerRadius: 1,
    },
  },
  {
    id: 'contour-2',
    task: '反向绕行，依次取 (0,0)、(2,5)、(8,0)，不指定倒角。',
    expected: {
      points: [
        [0, 0],
        [2, 5],
        [8, 0],
      ],
    },
  },
]);

const cross = subject(crossShapeDefinition.paramsSchema, [
  {
    id: 'cross-1',
    task: '所有臂统一粗 2、伸出 9，各用单个数。',
    expected: {
      width: 2,
      height: 9,
    },
  },
  {
    id: 'cross-2',
    task: '保留分层配置：粗细基准 3、水平 4、垂直 5；伸出基准 8、水平 9、垂直 10，上右下左分别覆盖为 11、12、13、14。',
    expected: {
      width: {
        default: 3,
        horizontal: 4,
        vertical: 5,
      },
      height: {
        default: 8,
        horizontal: 9,
        vertical: 10,
        top: 11,
        right: 12,
        bottom: 13,
        left: 14,
      },
    },
  },
]);

const sector = subject(sectorShapeDefinition.paramsSchema, [
  {
    id: 'sector-1',
    task: '从向右到向下画实心四分之一圆，半径 10。',
    expected: {
      innerRadius: 0,
      outerRadius: 10,
      startAngle: 0,
      endAngle: 90,
    },
  },
  {
    id: 'sector-2',
    task: '从向右到向下只画半径 10 的开放圆弧。',
    expected: {
      innerRadius: 10,
      outerRadius: 10,
      startAngle: 0,
      endAngle: 90,
    },
  },
  {
    id: 'sector-3',
    task: '四分之一圆环，起角 0°、终角 90°，内外半径分别 6、10，倒角 1。',
    expected: {
      innerRadius: 6,
      outerRadius: 10,
      startAngle: 0,
      endAngle: 90,
      cornerRadius: 1,
    },
  },
]);

const star = subject(starShapeDefinition.paramsSchema, [
  {
    id: 'star-1',
    task: '七尖星，凹口离中心 4、尖端离中心 10，从朝上顺时针转 15°，倒角 1。',
    expected: {
      points: 7,
      innerRadius: 4,
      outerRadius: 10,
      rotate: 15,
      cornerRadius: 1,
    },
  },
  {
    id: 'star-2',
    task: '七尖星从朝上逆时针 15°，凹口半径 4、尖端半径 10，不指定倒角。',
    expected: {
      points: 7,
      innerRadius: 4,
      outerRadius: 10,
      rotate: -15,
    },
  },
]);

const trapezoid = subject(trapezoidShapeDefinition.paramsSchema, [
  {
    id: 'trapezoid-1',
    task: '下边缩到上边的一半，倒角 2。',
    expected: {
      shortSide: 'bottom',
      shortSideRatio: 0.5,
      cornerRadius: 2,
    },
  },
  {
    id: 'trapezoid-2',
    task: '上边缩到下边的四分之三。',
    expected: {
      shortSide: 'top',
      shortSideRatio: 0.75,
    },
  },
]);

const parallelogram = subject(parallelogramShapeDefinition.paramsSchema, [
  {
    id: 'parallelogram-1',
    task: '上边向左偏，斜边与水平夹角 60°，倒角 2。',
    expected: {
      slantDirection: 'left',
      slantAngle: 60,
      cornerRadius: 2,
    },
  },
  {
    id: 'parallelogram-2',
    task: '上边向右偏，斜边与水平夹角 30°。',
    expected: {
      slantDirection: 'right',
      slantAngle: 30,
    },
  },
]);

const hexagon = subject(hexagonShapeDefinition.paramsSchema, [
  {
    id: 'hexagon-1',
    task: '两端肩部的水平深度为 6，顶点倒圆 2。',
    expected: {
      shoulderDepth: 6,
      cornerRadius: 2,
    },
  },
  {
    id: 'hexagon-2',
    task: '两端肩部深度改为 2，倒圆 1。',
    expected: {
      shoulderDepth: 2,
      cornerRadius: 1,
    },
  },
]);

const ellipticCap = subject(cylinderShapeDefinition.paramsSchema, [
  {
    id: 'elliptic-cap-1',
    task: '端部沿水平方向排列，每端深入 5。',
    expected: {
      axis: 'horizontal',
      capDepth: 5,
    },
  },
  {
    id: 'elliptic-cap-2',
    task: '端部沿竖直方向排列，每端深入 3。',
    expected: {
      axis: 'vertical',
      capDepth: 3,
    },
  },
]);

export const shapeSuites = [contour, cross, sector, star, trapezoid, parallelogram, hexagon, ellipticCap];
