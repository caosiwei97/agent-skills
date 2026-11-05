import { useState, useMemo } from 'react';
import { Table, Tag, Typography } from 'antd';
import { ApiOutlined, DatabaseOutlined, RightOutlined } from '@ant-design/icons';
import MermaidDiagram from '../components/MermaidDiagram';

export interface LessonApiData {
  method: string;
  path: string;
  auth?: string;
  surface?: string;
  section?: string;
  status?: string;
  query?: string;
  requestNote?: string;
  responseNote?: string;
  requestExample?: unknown;
  requestSpecification?: unknown;
  responseExample?: unknown;
  completeExamples?: Array<{ label: string; value: unknown }>;
}

export interface DbField {
  name: string;
  type: string;
  key?: 'PK' | 'FK' | 'UQ';
  note?: string;
}

export interface DbTable {
  name: string;
  note?: string;
  fields: DbField[];
}

export interface LessonDbData {
  note?: string;
  relations?: string;
  diagram?: string | null;
  tables?: DbTable[];
}

interface ApiTabProps {
  api: LessonApiData | null;
  db: LessonDbData | null;
}

const METHOD_COLORS: Record<string, string> = {
  GET: '#6a9955',
  POST: '#569cd6',
  PUT: '#dcdcaa',
  PATCH: '#c586c0',
  DELETE: '#f44747',
};

function JsonBlock({ value, title }: { value: unknown; title: string }) {
  const [open, setOpen] = useState(false);
  const text = useMemo(() => JSON.stringify(value, null, 2) ?? 'null', [value]);
  return (
    <div style={{ border: '1px solid #333', borderRadius: 4, overflow: 'hidden', marginBottom: 10 }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 6, textAlign: 'left',
          background: '#2d2d2d', color: '#bbb', border: 'none', padding: '6px 10px',
          fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
        }}
      >
        <RightOutlined style={{ fontSize: 9, color: '#666', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }} />
        {title}
      </button>
      {open && (
        <pre style={{ margin: 0, padding: 12, background: '#1a1a1a', overflowX: 'auto', fontSize: 12, lineHeight: 1.6, color: '#9cdcfe', fontFamily: "'Menlo', 'Monaco', 'Courier New', monospace" }}>
          {text}
        </pre>
      )}
    </div>
  );
}

function flatten(value: unknown, prefix = ''): Array<{ name: string; type: string; sample: string }> {
  if (value === null || value === undefined) return [];
  if (typeof value !== 'object') return [{ name: prefix || '值', type: typeof value, sample: JSON.stringify(value) }];
  if (Array.isArray(value)) {
    const rows: Array<{ name: string; type: string; sample: string }> = [];
    rows.push({ name: prefix, type: `array[${value.length}]`, sample: '' });
    value.slice(0, 3).forEach((v, i) => rows.push(...flatten(v, `${prefix}[${i}]`)));
    return rows;
  }
  const rows: Array<{ name: string; type: string; sample: string }> = [];
  for (const [k, v] of Object.entries(value)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object') {
      rows.push(...flatten(v, full));
    } else {
      rows.push({ name: full, type: v === null ? 'null' : typeof v, sample: JSON.stringify(v) ?? 'undefined' });
    }
  }
  return rows;
}

export default function ApiTab({ api, db }: ApiTabProps) {
  if (!api && !db) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555', fontSize: 13, background: '#1a1a1a' }}>
        暂无接口与数据内容
      </div>
    );
  }

  const methodColor = api ? (METHOD_COLORS[api.method.toUpperCase()] || '#888') : '#888';

  return (
    <div style={{ position: 'absolute', inset: 0, overflowY: 'auto', background: '#1e1e1e', padding: '18px 26px 40px' }}>
      {api && (
        <section style={{ marginBottom: 26 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
            <ApiOutlined style={{ color: '#4ec9b0', fontSize: 16 }} />
            <Tag color={methodColor} style={{ margin: 0, fontFamily: 'Menlo, monospace', fontWeight: 600, fontSize: 12 }}>{api.method}</Tag>
            <Typography.Text code style={{ color: '#dcdcaa', fontSize: 14, background: '#1a1a1a', padding: '2px 8px', borderRadius: 3 }}>{api.path}</Typography.Text>
            {api.surface && <Tag style={{ margin: 0, color: '#888', borderColor: '#333', fontSize: 11 }}>{api.surface}</Tag>}
            {api.section && <Tag style={{ margin: 0, color: '#888', borderColor: '#333', fontSize: 11 }}>{api.section}</Tag>}
            {api.status && <Tag style={{ margin: 0, color: '#c586c0', borderColor: '#553', fontSize: 11 }}>{api.status}</Tag>}
          </div>
          {api.auth && <p style={{ color: '#999', fontSize: 12, margin: '0 0 12px' }}>认证：{api.auth}</p>}
          {api.query && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>Query</div>
              <p style={{ color: '#bbb', fontSize: 13, margin: 0 }}>{api.query}</p>
            </div>
          )}
          {api.requestNote && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>请求参数</div>
              <p style={{ color: '#bbb', fontSize: 13, margin: 0, whiteSpace: 'pre-wrap' }}>{api.requestNote}</p>
            </div>
          )}
          {api.responseNote && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>返回结果</div>
              <p style={{ color: '#bbb', fontSize: 13, margin: 0, whiteSpace: 'pre-wrap' }}>{api.responseNote}</p>
            </div>
          )}
          {api.requestExample !== undefined && api.requestExample !== null && (
            <JsonBlock title="请求示例" value={api.requestExample} />
          )}
          {api.requestSpecification !== undefined && api.requestSpecification !== null && (
            <JsonBlock title="请求规范" value={api.requestSpecification} />
          )}
          {api.responseExample !== undefined && api.responseExample !== null && (
            <JsonBlock title="返回示例" value={api.responseExample} />
          )}
          {api.completeExamples?.map((ex, i) => (
            <JsonBlock key={i} title={ex.label} value={ex.value} />
          ))}
        </section>
      )}

      {db && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <DatabaseOutlined style={{ color: '#4ec9b0', fontSize: 16 }} />
            <span style={{ color: '#e0e0e0', fontWeight: 500, fontSize: 15 }}>数据库设计</span>
            <span style={{ color: '#666', fontSize: 11 }}>提案 · 未实施</span>
          </div>
          {db.note && <p style={{ color: '#999', fontSize: 12, margin: '0 0 12px' }}>{db.note}</p>}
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
          {db.diagram && (
            <div style={{ position: 'relative', height: 360, border: '1px solid #333', borderRadius: 4, overflow: 'hidden', marginTop: 6 }}>
              <div style={{ position: 'absolute', top: 8, left: 12, zIndex: 5, fontSize: 11, color: '#888', letterSpacing: '.05em' }}>ER 关系（本课涉及表）</div>
              <MermaidDiagram diagramMmd={db.diagram} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
