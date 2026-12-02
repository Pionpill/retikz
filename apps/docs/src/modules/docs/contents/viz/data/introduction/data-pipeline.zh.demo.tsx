import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

/**
 * 数据简介的“数据流水线”插图
 * @description 外部数据在运行时与可序列化规则汇入数据管线，经解析、校验与变换输出规范化结果，再交给不同消费模块
 */
const Demo: FC = () => (
  <Layout>
    <Node id="ext" position={[-255, -16]} style={{ stroke: 'none' }} layout={{ textAlign: 'middle', lineHeight: 16 }}>
      <Text font={{ size: 15, weight: 'bold' }}>外部数据</Text>
      <Text fill="gray" font={{ size: 12 }}>
        运行时传入
      </Text>
    </Node>
    <Node id="layer" position={[-85, -16]} style={{ stroke: 'none' }} layout={{ textAlign: 'middle', lineHeight: 16 }}>
      <Text font={{ size: 15, weight: 'bold' }}>数据管线</Text>
      <Text fill="gray" font={{ size: 12 }}>
        解析 · 校验 · 变换
      </Text>
    </Node>
    <Node id="channel" position={[90, -16]} style={{ stroke: 'none' }} layout={{ textAlign: 'middle', lineHeight: 16 }}>
      <Text font={{ size: 15, weight: 'bold' }}>规范化结果</Text>
      <Text fill="gray" font={{ size: 12 }}>
        规范化行 · 字段模型
      </Text>
    </Node>
    <Node
      id="consume"
      position={[265, -16]}
      style={{ stroke: 'none' }}
      layout={{ textAlign: 'middle', lineHeight: 16 }}
    >
      <Text font={{ size: 15, weight: 'bold' }}>下游消费</Text>
      <Text fill="gray" font={{ size: 12 }}>
        Plot · Table · 业务代码
      </Text>
    </Node>

    <Draw way={['ext', 'layer']} arrow="->" />
    <Draw way={['layer', 'channel']} arrow="->" />
    <Draw way={['channel', 'consume']} arrow="->" />

    <Node id="note" position={[-85, 70]} style={{ stroke: 'none' }} layout={{ textAlign: 'middle' }}>
      <Text fill="gray" font={{ size: 12 }}>
        可序列化规则：字段模型 · 格式 · 变换
      </Text>
    </Node>
    <Draw way={['note', 'layer']} arrow="->" style={{ stroke: 'gray', dashPattern: [4, 3] }} />
  </Layout>
);

export default Demo;
