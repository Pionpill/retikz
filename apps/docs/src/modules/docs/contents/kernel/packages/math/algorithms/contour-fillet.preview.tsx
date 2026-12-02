import type { ContourCommand, ContourSegment, Position } from '@retikz/math';
import {
  alignAngleSweep,
  buildContourCommands,
  intersectContourRay,
  pointAtArcAngle,
  solveContourFillets,
  vector2,
  verticesToSegments,
} from '@retikz/math';
import { Draw, Layout, Path, Step } from '@retikz/react';
import { Circle } from '@retikz/standard-react/shape';

const ORIGIN: Position = [0, 0];

const RAY_GUIDE_LENGTH = 128;

const createStarVertices = (): Array<Position> =>
  Array.from({ length: 10 }, (_, index) => pointAtArcAngle(ORIGIN, index % 2 === 0 ? 84 : 40, -90 + index * 36));

const ARC_CENTER: Position = [-20, 0];

const ARC_RADIUS = 112;

const ARC_START = pointAtArcAngle(ARC_CENTER, ARC_RADIUS, -44);

const ARC_END = pointAtArcAngle(ARC_CENTER, ARC_RADIUS, 44);

const ContourShapes = {
  pentagon: verticesToSegments([
    [0, -78],
    [102, -22],
    [66, 72],
    [-66, 72],
    [-102, -22],
  ]),
  star: verticesToSegments(createStarVertices()),
  arcCap: [
    { kind: 'line', from: [-92, 54], to: [-92, -54] },
    { kind: 'line', from: [-92, -54], to: ARC_START },
    { kind: 'arc', center: ARC_CENTER, radius: ARC_RADIUS, startAngle: -44, endAngle: 44, counterClockwise: false },
    { kind: 'line', from: ARC_END, to: [-92, 54] },
  ],
} satisfies Record<ContourFilletPreviewValues['shape'], Array<ContourSegment>>;

const renderContourSteps = (commands: Array<ContourCommand>) =>
  commands.map((command, index) => {
    if (command.kind === 'move') return <Step key={index} kind="move" to={command.to} />;
    if (command.kind === 'line') return <Step key={index} kind="line" to={command.to} />;
    if (command.kind === 'close') return <Step key={index} kind="cycle" />;
    const aligned = alignAngleSweep(command.startAngle, command.endAngle, command.counterClockwise ?? false);
    return (
      <Step
        key={index}
        kind="arc"
        center={command.center}
        radius={command.radius}
        startAngle={aligned.start}
        endAngle={aligned.end}
      />
    );
  });

/** 图形参数 */
export type ContourFilletPreviewValues = {
  shape: 'pentagon' | 'star' | 'arcCap';
  radius: number;
  rayAngle: number;
};

/** 绘制圆角轮廓与倒角感知射线求交示例 */
export const ContourFilletPreview = (values: ContourFilletPreviewValues) => {
  const segments = ContourShapes[values.shape];
  const fillets = solveContourFillets(segments, values.radius) ?? [];
  const originalCommands = buildContourCommands(segments, []);
  const filletedCommands = buildContourCommands(segments, fillets);
  const direction = vector2.fromAngleDegrees(values.rayAngle);
  const rayTarget: Position = [direction[0] * RAY_GUIDE_LENGTH, direction[1] * RAY_GUIDE_LENGTH];
  const hit = intersectContourRay(segments, ORIGIN, rayTarget, fillets);

  return (
    <Layout viewBox={{ x: -165, y: -108, width: 330, height: 216 }}>
      <Path style={{ stroke: 'gray', opacity: 0.55, strokeWidth: 1.5, dashPattern: [4, 3], fill: 'none' }}>
        {renderContourSteps(originalCommands)}
      </Path>
      <Path style={{ stroke: 'dodgerblue', strokeWidth: 2.5, fill: 'rgba(30, 144, 255, 0.08)' }}>
        {renderContourSteps(filletedCommands)}
      </Path>
      <Draw
        way={[ORIGIN, rayTarget]}
        style={{ stroke: 'gray', opacity: 0.65, strokeWidth: 1.5, dashPattern: [1, 4], lineCap: 'round' }}
      />
      {hit !== undefined && <Draw way={[ORIGIN, hit]} arrow="->" style={{ stroke: 'darkorange', strokeWidth: 2 }} />}
      <Circle center={ORIGIN} radius={3.5} style={{ fill: 'gray', stroke: 'none' }} />
      {hit !== undefined && <Circle center={hit} radius={5} style={{ fill: 'darkviolet', stroke: 'none' }} />}
    </Layout>
  );
};
