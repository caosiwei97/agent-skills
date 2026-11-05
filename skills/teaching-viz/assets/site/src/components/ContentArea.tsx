import { useMemo } from 'react';
import { Tabs, Empty } from 'antd';
import {
  CodeOutlined,
  ReadOutlined,
  ApartmentOutlined,
  DesktopOutlined,
  BorderOutlined,
  ApiOutlined,
  DatabaseOutlined,
} from '@ant-design/icons';
import type { FullCaseData, LessonApi, LessonDb } from '@/lib/types';
import CodeTab from '../tabs/CodeTab';
import ExcalidrawTab from '../tabs/ExcalidrawTab';
import KnowledgeTab from '../tabs/KnowledgeTab';
import DiagramTab from '../tabs/DiagramTab';
import InteractiveTab from '../tabs/InteractiveTab';
import ApiTab from '../tabs/ApiTab';
import DbTab from '../tabs/DbTab';

interface ContentAreaProps {
  selectedCase: FullCaseData | null;
  selectedFile: string | null;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onSelectFile: (path: string, name: string) => void;
  overviewScene: Record<string, unknown> | null;
  getFileSource: (filePath: string) => string | null;
  libData: Record<string, string>;
  runtimeDependencies: Record<string, string>;
  lessonMap: Record<string, { id: string; api: LessonApi | null; db: LessonDb | null; views?: Record<string, boolean> }>;
}

const TAB_DEFS = [
  { id: 'knowledge', label: '知识点', icon: <ReadOutlined /> },
  { id: 'api', label: '接口', icon: <ApiOutlined /> },
  { id: 'db', label: '数据库', icon: <DatabaseOutlined /> },
  { id: 'excalidraw', label: '全景图', icon: <BorderOutlined /> },
  { id: 'diagram', label: '流程图', icon: <ApartmentOutlined /> },
  { id: 'interactive', label: '交互演示', icon: <DesktopOutlined /> },
  { id: 'code', label: '代码', icon: <CodeOutlined /> },
];

const DEFAULT_VIEWS: Record<string, boolean> = {
  knowledge: true,
  api: true,
  db: true,
  sequence: true,
  interactive: true,
  code: false,
};

const OVERVIEW_CASE_ID = '__overview__';

export default function ContentArea({
  selectedCase,
  selectedFile,
  activeTab,
  onTabChange,
  onSelectFile,
  overviewScene,
  getFileSource,
  libData,
  runtimeDependencies,
  lessonMap,
}: ContentAreaProps) {
  const isOverview = selectedCase?.id === OVERVIEW_CASE_ID;

  const visibleTabs = useMemo(() => {
    if (!selectedCase) return [];
    if (isOverview) {
      const content = selectedCase.content;
      return TAB_DEFS.filter((t) => {
        if (t.id === 'knowledge') return content.knowledge;
        if (t.id === 'excalidraw') return content.excalidraw;
        return false;
      });
    }
    const content = selectedCase.content;
    const lesson = lessonMap[selectedCase.id];
    const views = { ...DEFAULT_VIEWS, ...(lesson?.views ?? {}) };
    const hasApi = !!(lesson && lesson.api);
    const hasDb = !!(lesson && lesson.db);
    return TAB_DEFS.filter((t) => {
      if (t.id === 'knowledge') return (content.knowledge || content.mindmap) && views.knowledge !== false;
      if (t.id === 'api') return hasApi && views.api !== false;
      if (t.id === 'db') return hasDb && views.db !== false;
      if (t.id === 'diagram') return content.diagram && views.sequence !== false;
      if (t.id === 'interactive') return content.interactive && views.interactive !== false;
      if (t.id === 'code') return views.code === true;
      if (t.id === 'excalidraw') return content.excalidraw;
      return false;
    });
  }, [selectedCase, isOverview, lessonMap]);

  if (!selectedCase) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1e1e1e' }}>
        <Empty
          image={<ReadOutlined style={{ fontSize: 48, color: '#333' }} />}
          description={<span style={{ color: '#666', fontSize: 13 }}>从左侧选择一个知识点开始学习</span>}
        />
      </div>
    );
  }

  const tabItems = visibleTabs.map((tab) => ({
    key: tab.id,
    label: (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        {tab.icon}
        {tab.label}
      </span>
    ),
    children: (
      <div style={{ height: 'calc(100vh - 40px - 46px)', overflow: 'hidden', position: 'relative' }}>
        {tab.id === 'api' && !isOverview && selectedCase && (
          <ApiTab api={lessonMap[selectedCase.id]?.api ?? null} db={null} />
        )}
        {tab.id === 'db' && !isOverview && selectedCase && (
          <DbTab db={lessonMap[selectedCase.id]?.db ?? null} />
        )}
        {tab.id === 'code' && selectedFile && (
          <CodeTab selectedCase={selectedCase} selectedFile={selectedFile} onSelectFile={onSelectFile} getFileSource={getFileSource} libData={libData} runtimeDependencies={runtimeDependencies} />
        )}
        {tab.id === 'excalidraw' && (
          <ExcalidrawTab sceneData={isOverview ? overviewScene : selectedCase.excalidrawScene} />
        )}
        {tab.id === 'knowledge' && (
          <KnowledgeTab knowledgeMd={selectedCase.knowledgeMd} mindmapMd={isOverview ? null : selectedCase.mindmapMd} />
        )}
        {tab.id === 'diagram' && !isOverview && (
          <DiagramTab diagramMmd={selectedCase.diagramMmd} diagramHtml={selectedCase.diagramHtml} />
        )}
        {tab.id === 'interactive' && !isOverview && (
          <InteractiveTab caseId={selectedCase.id} interactiveHtml={selectedCase.interactiveHtml} />
        )}
      </div>
    ),
  }));

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#1e1e1e' }}>
      <Tabs
        activeKey={activeTab}
        onChange={onTabChange}
        items={tabItems}
        style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
        tabBarStyle={{ margin: 0, padding: '0 12px', background: '#252526', borderBottom: '1px solid #333', minHeight: 38 }}
      />
    </div>
  );
}
