interface InteractiveTabProps {
  caseId: string;
  interactiveHtml: string | null;
}

export default function InteractiveTab({ interactiveHtml }: InteractiveTabProps) {
  if (!interactiveHtml) {
    return (
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
        justifyContent: 'center', color: '#555', fontSize: 13, background: '#1a1a1a',
      }}>
        暂无交互演示内容
      </div>
    );
  }

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#1a1a1a' }}>
      <iframe
        sandbox="allow-scripts allow-same-origin"
        srcDoc={interactiveHtml}
        style={{ width: '100%', height: '100%', border: 'none', background: '#1a1a1a' }}
        title="Interactive Demo"
      />
    </div>
  );
}
