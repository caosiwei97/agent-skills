import { useEffect, useState, useRef, useCallback } from 'react';
import { Spin, Button } from 'antd';
import {
  FullscreenOutlined,
  FullscreenExitOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import mermaid from 'mermaid';

interface MermaidDiagramProps {
  diagramMmd: string | null;
}

let mermaidInitialized = false;
let mermaidCounter = 0;

function ensureMermaidInit() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: 'dark',
    securityLevel: 'loose',
    themeVariables: {
      primaryColor: '#4ec9b0',
      primaryTextColor: '#e0e0e0',
      lineColor: '#888',
      background: '#1e1e1e',
      mainBkg: '#2d2d2d',
      nodeBorder: '#4ec9b0',
      nodeTextColor: '#e0e0e0',
      clusterBkg: '#252526',
      titleColor: '#e0e0e0',
      edgeLabelBackground: '#2d2d2d',
    },
  });
  mermaidInitialized = true;
}

export default function MermaidDiagram({ diagramMmd }: MermaidDiagramProps) {
  const [svgHtml, setSvgHtml] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const transformRef = useRef({ scale: 1, tx: 0, ty: 0 });
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  const applyTransform = useCallback(() => {
    const { scale, tx, ty } = transformRef.current;
    if (contentRef.current) {
      contentRef.current.style.transform = `scale(${scale}) translate(${tx}px, ${ty}px)`;
    }
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.15 : 0.15;
    transformRef.current.scale = Math.min(5, Math.max(0.1, transformRef.current.scale + delta));
    applyTransform();
  }, [applyTransform]);

  const runRender = useCallback(async () => {
    if (!diagramMmd) return;
    setError(false);
    setSvgHtml(null);
    ensureMermaidInit();
    const id = `mmd-shared-${++mermaidCounter}`;
    try {
      const { svg } = await mermaid.render(id, diagramMmd);
      setSvgHtml(svg);
      transformRef.current = { scale: 1, tx: 0, ty: 0 };
      applyTransform();
    } catch {
      setError(true);
    }
  }, [diagramMmd, applyTransform]);

  useEffect(() => {
    runRender();
  }, [runRender]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toolbar = (
    <div style={{ position: 'absolute', top: 8, right: 8, zIndex: 10, display: 'flex', gap: 4 }}>
      <Button type="text" size="small" onClick={() => { transformRef.current.scale = Math.min(5, transformRef.current.scale * 1.2); applyTransform(); }} style={{ color: '#888', background: 'rgba(30,30,30,0.85)' }}><ZoomInOutlined /></Button>
      <Button type="text" size="small" onClick={() => { transformRef.current.scale = Math.max(0.1, transformRef.current.scale / 1.2); applyTransform(); }} style={{ color: '#888', background: 'rgba(30,30,30,0.85)' }}><ZoomOutOutlined /></Button>
      <Button type="text" size="small" onClick={runRender} style={{ color: '#888', background: 'rgba(30,30,30,0.85)' }}><ReloadOutlined /></Button>
      <Button type="text" size="small" onClick={() => {
        if (document.fullscreenElement) document.exitFullscreen();
        else containerRef.current?.requestFullscreen();
      }} style={{ color: '#888', background: 'rgba(30,30,30,0.85)' }}>
        {isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
      </Button>
    </div>
  );

  return (
    <div ref={containerRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: isFullscreen ? '#141414' : '#1e1e1e' }}>
      {toolbar}
      {error && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#f44747', fontSize: 13 }}>
          图表渲染失败
        </div>
      )}
      {!svgHtml && !error && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          <Spin />
        </div>
      )}
      {svgHtml && (
        <div
          style={{ position: 'absolute', inset: 0, overflow: 'hidden', cursor: isDragging.current ? 'grabbing' : 'grab', padding: 16 }}
          onWheel={handleWheel}
          onMouseDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            isDragging.current = true;
            lastPos.current = { x: e.clientX, y: e.clientY };
          }}
          onMouseMove={(e) => {
            if (!isDragging.current) return;
            const dx = e.clientX - lastPos.current.x;
            const dy = e.clientY - lastPos.current.y;
            lastPos.current = { x: e.clientX, y: e.clientY };
            transformRef.current.tx += dx / transformRef.current.scale;
            transformRef.current.ty += dy / transformRef.current.scale;
            applyTransform();
          }}
          onMouseUp={() => { isDragging.current = false; }}
          onMouseLeave={() => { isDragging.current = false; }}
        >
          <div
            ref={contentRef}
            style={{ transformOrigin: 'center center', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            dangerouslySetInnerHTML={{ __html: svgHtml }}
          />
        </div>
      )}
    </div>
  );
}
