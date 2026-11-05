export interface CaseContent {
  knowledge: boolean;
  diagram: boolean;
  interactive: boolean;
  mindmap: boolean;
  excalidraw: boolean;
}

export interface CaseListItem {
  id: string;
  title: string;
  group: string;
  description: string;
  section: string;
  content: CaseContent;
  files: string[];
}

export interface FullCaseData extends CaseListItem {
  indexSource: string;
  knowledgeMd: string | null;
  diagramMmd: string | null;
  diagramHtml: string | null;
  mindmapMd: string | null;
  interactiveHtml: string | null;
  excalidrawScene: Record<string, unknown> | null;
}

export interface LibFileData {
  name: string;
  source: string;
}

export interface CourseMeta {
  title: string;
  description: string;
  status: string;
  overviewTitle: string;
  overviewFile: string | null;
  excalidrawScene: Record<string, unknown> | null;
  overviewMd: string | null;
  runtimeDependencies: Record<string, string>;
}

export interface LessonApi {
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

export interface LessonDbTable {
  name: string;
  note?: string;
  fields: Array<{ name: string; type: string; key?: string; note?: string }>;
}

export interface LessonDb {
  note?: string;
  relations?: string;
  diagram?: string | null;
  tables?: LessonDbTable[];
}
