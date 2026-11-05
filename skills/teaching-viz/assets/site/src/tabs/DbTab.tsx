import { Table, Tag, Typography } from 'antd';
import { DatabaseOutlined } from '@ant-design/icons';
import MermaidDiagram from '../components/MermaidDiagram';
import type { LessonDbData } from './ApiTab';

interface DbTabProps {
  db: LessonDbData | null;
}

export default function DbTab({ db }: DbTabProps) {
  if (!db || (!db.tables?.length && !db.diagram && !db.relations)) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555', fontSize: 13, background: '#1a1a1a' }}>
        暂无数据库设计内容
      </div>
    );
  }

  return (
    <div style={{ position: 'absolute', inset: 0, overflowY: 'auto', background: '#1e1e1e', padding: '18px 26px 40px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <DatabaseOutlined style={{ color: '#4ec9b0', fontSize: 16 }} />
        <span style={{ color: '#e0e0e0', fontWeight: 500, fontSize: 15 }}>数据库设计</span>
        <span style={{ color: '#666', fontSize: 11 }}>提案 · 未实施</span>
      </div>
      {db.note && <p style={{ color: '#999', fontSize: 12, margin: '0 0 14px' }}>{db.note}</p>}
      {db.diagram && (
        <div style={{ position: 'relative', height: 380, border: '1px solid #333', borderRadius: 4, overflow: 'hidden', marginBottom: 18 }}>
          <div style={{ position: 'absolute', top: 8, left: 12, zIndex: 5, fontSize: 11, color: '#888', letterSpacing: '.05em' }}>ER 关系（本课涉及表）</div>
          <MermaidDiagram diagramMmd={db.diagram} />
        </div>
      )}
      {db.relations && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>表间关系</div>
          <p style={{ color: '#bbb', fontSize: 13, margin: 0 }}>{db.relations}</p>
        </div>
      )}
      {db.tables?.map((t) => (
        <div key={t.name} style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
            <span style={{ fontFamily: 'Menlo, monospace', color: '#dcdcaa', fontSize: 13, fontWeight: 600 }}>{t.name}</span>
            {t.note && <span style={{ color: '#777', fontSize: 11 }}>{t.note}</span>}
          </div>
          <Table
            size="small"
            pagination={false}
            dataSource={t.fields.map((f, i) => ({ key: i, ...f }))}
            columns={[
              { title: '字段', dataIndex: 'name', width: 220, render: (v: string) => <span style={{ fontFamily: 'Menlo, monospace', fontSize: 12, color: '#9cdcfe' }}>{v}</span> },
              { title: '类型', dataIndex: 'type', width: 160, render: (v: string) => <span style={{ fontSize: 11, color: '#4ec9b0' }}>{v}</span> },
              { title: '键', dataIndex: 'key', width: 60, render: (v?: string) => v ? <Tag style={{ margin: 0, fontSize: 10, color: '#c586c0', borderColor: '#553', background: 'transparent' }}>{v}</Tag> : null },
              { title: '说明', dataIndex: 'note', render: (v?: string) => <span style={{ fontSize: 12, color: '#999' }}>{v}</span> },
            ]}
            style={{ background: 'transparent' }}
          />
        </div>
      ))}
    </div>
  );
}
