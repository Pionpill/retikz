import type { IRScene } from '@retikz/core';

import { Node, Path, Step } from '../src';

/** 为共享整图及其编辑生成平铺矩形和直线 JSX，不实现通用 IR 转换器 */
export const createSceneJsx = (ir: IRScene) =>
  ir.children.map(child => {
    if ('namespace' in child) throw new Error('共享整图不含 Composite');
    if (child.type === 'node')
      return (
        <Node
          key={child.id}
          id={child.id}
          position={child.position}
          shape={child.shape}
          layout={child.layout}
          style={child.style}
        />
      );
    if (child.type !== 'path' || !child.children) throw new Error('共享整图只接受 Node 或直线 Path');
    return (
      <Path key={child.id} id={child.id} style={child.style}>
        {child.children.map((step, index) => {
          if (step.kind !== 'move' && step.kind !== 'line') throw new Error('共享整图只接受 move / line 步骤');
          return <Step key={index} kind={step.kind} to={step.to} />;
        })}
      </Path>
    );
  });
