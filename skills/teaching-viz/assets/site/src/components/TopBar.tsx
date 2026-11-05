import { BookOutlined, RightOutlined } from '@ant-design/icons';

interface TopBarProps {
  selectedCase: { title: string } | null;
  isOverview: boolean;
  siteTitle: string;
  statusText: string;
  overviewTitle: string;
}

export default function TopBar({ selectedCase, isOverview, siteTitle, statusText, overviewTitle }: TopBarProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#aaa', whiteSpace: 'nowrap', overflow: 'hidden', width: '100%' }}>
      {isOverview ? (
        <>
          <span style={{ color: '#888' }}>{siteTitle}</span>
          <RightOutlined style={{ fontSize: 8, color: '#666' }} />
          <span style={{ color: '#e0e0e0', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <BookOutlined style={{ fontSize: 12, color: '#4ec9b0' }} />
            {overviewTitle}
          </span>
        </>
      ) : selectedCase ? (
        <>
          <span style={{ color: '#888' }}>{siteTitle}</span>
          <RightOutlined style={{ fontSize: 8, color: '#666' }} />
          <span style={{ color: '#e0e0e0', fontWeight: 500 }}>{selectedCase.title}</span>
        </>
      ) : (
        <span style={{ color: '#888' }}>{siteTitle}</span>
      )}
      <span style={{ flex: 1 }} />
      {statusText && (
        <span style={{ color: '#666', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis' }}>{statusText}</span>
      )}
    </div>
  );
}
