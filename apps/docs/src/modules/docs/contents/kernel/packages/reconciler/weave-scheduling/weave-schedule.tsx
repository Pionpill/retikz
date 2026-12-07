import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, FunctionBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { weaveScheduleI18n } from './weave-schedule.i18n';

/** Weave 调度队列与依赖传播契约 Block 图的语言 */
export type WeaveScheduleProps = { lang?: Lang };

/** 用 ClassBlock 与 FunctionBlock 展示 lookup、WeaveTaskQueue 与 notifyConsumers 的协作契约 */
const WeaveSchedule: FC<WeaveScheduleProps> = props => {
  const { lang = 'zh' } = props;
  const t = weaveScheduleI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <FunctionBlock
            id="ws-bind"
            size={{ x: { kind: 'fixed', value: 274 } }}
            name="lookup (BindingFlow)"
            description={t.bindDesc}
            sectionFieldDirections={{ body: 'column' }}
            params={[
              { name: 'consumer / name', type: 'WeaveEntry / string' },
              { name: 'closed', type: 'boolean' },
            ]}
            body={[...t.bindBody]}
            returns="NamespaceEntry | undefined"
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <ClassBlock
            id="ws-queue"
            size={{ x: { kind: 'fixed', value: 256 } }}
            name="WeaveTaskQueue"
            description={t.queueDesc}
            attributes={[
              { name: 'tasks', type: 'Map<Entry, Map<Phase, Rec>>' },
              { name: 'ready / cursor', type: 'TaskRecord[] / number' },
              { name: 'active', type: 'WeaveTaskAddress[]' },
              { name: 'failure?', type: 'RetikzError' },
            ]}
            methods={[
              { id: 'ws-q-req', name: 'request / invalidate', params: ['address'], returns: 'void' },
              { id: 'ws-q-pull', name: 'require', params: ['address', 'exec?'], returns: 'void' },
              { name: 'flush', returns: 'void' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FunctionBlock
            id="ws-dep"
            size={{ x: { kind: 'fixed', value: 274 } }}
            name="notifyConsumers"
            description={t.depDesc}
            sectionFieldDirections={{ body: 'column' }}
            params={[{ name: 'task', type: 'WeaveTaskAddress' }]}
            body={[...t.depBody]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'ws-b-req', anchor: 'out' }, '-|-', { id: 'ws-q-pull', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'ws-d-req', anchor: 'in' }, '-|-', { id: 'ws-q-req', anchor: 'out' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default WeaveSchedule;
