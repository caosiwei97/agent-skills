import MermaidDiagram from '../components/MermaidDiagram';

interface DiagramTabProps {
  diagramMmd: string | null;
  diagramHtml: string | null;
}

export default function DiagramTab({ diagramMmd, diagramHtml }: DiagramTabProps) {
  // If HTML diagram is available, render it via iframe
  if (diagramHtml) {
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#1e1e1e' }}>
        <iframe
          srcDoc={diagramHtml}
          style={{ width: '100%', height: '100%', border: 'none' }}
          sandbox="allow-scripts"
        />
      </div>
    );
  }

  return <MermaidDiagram diagramMmd={diagramMmd} />;
}
