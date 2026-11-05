import fs from 'node:fs';
import path from 'node:path';

const EXCLUDED_DIRS = new Set(['lib', 'content', 'source', 'assets', 'apps', 'node_modules', 'dist', '.git']);

function resolveCasesDir(): string {
  const candidates = [
    path.resolve(import.meta.dirname, '../../cases'),
    path.resolve(process.cwd(), 'cases'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  throw new Error('Could not find cases/ directory');
}

function parseMetadata(indexSource: string, fallbackId: string) {
  const title = indexSource.match(/@title\s+(.+)/)?.[1]?.trim() || fallbackId;
  const group = indexSource.match(/@group\s+(.+)/)?.[1]?.trim() || '未分组';
  const description = indexSource.match(/@description\s+(.+)/)?.[1]?.trim() || '';
  return { title, group, description };
}

export async function casesLoader() {
  const casesDir = resolveCasesDir();
  const entries = fs.readdirSync(casesDir, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.') && !EXCLUDED_DIRS.has(d.name));

  const groupOrder: string[] = [];
  const groupCounters: Record<string, number> = {};
  const results: Array<Record<string, unknown>> = [];

  for (const entry of entries) {
    const caseDir = path.join(casesDir, entry.name);
    const files = fs.readdirSync(caseDir).filter(f => !f.startsWith('_'));
    const indexPath = path.join(caseDir, 'index.mjs');

    if (!fs.existsSync(indexPath)) continue;

    const indexSource = fs.readFileSync(indexPath, 'utf-8');
    const { title, group, description } = parseMetadata(indexSource, entry.name);

    if (!groupOrder.includes(group)) groupOrder.push(group);
    groupCounters[group] = (groupCounters[group] || 0) + 1;
    const section = `${groupOrder.indexOf(group) + 1}.${groupCounters[group]}`;

    const hasFile = (name: string) => files.includes(name);
    const readFile = (name: string) => fs.readFileSync(path.join(caseDir, name), 'utf-8');

    let excalidrawScene: Record<string, unknown> | null = null;
    if (hasFile('overview.excalidraw')) {
      try { excalidrawScene = JSON.parse(readFile('overview.excalidraw')); } catch {}
    }

    results.push({
      id: entry.name,
      title,
      group,
      description,
      section,
      files,
      content: {
        knowledge: hasFile('knowledge.md'),
        diagram: hasFile('diagram.html') || hasFile('diagram.mmd'),
        interactive: hasFile('interactive.html'),
        mindmap: hasFile('mindmap.md'),
        excalidraw: !!excalidrawScene,
      },
      indexSource,
      knowledgeMd: hasFile('knowledge.md') ? readFile('knowledge.md') : null,
      diagramMmd: hasFile('diagram.mmd') ? readFile('diagram.mmd') : null,
      diagramHtml: hasFile('diagram.html') ? readFile('diagram.html') : null,
      mindmapMd: hasFile('mindmap.md') ? readFile('mindmap.md') : null,
      interactiveHtml: hasFile('interactive.html') ? readFile('interactive.html') : null,
      excalidrawScene,
    });
  }

  return results;
}

export async function libLoader() {
  const casesDir = resolveCasesDir();
  const libDir = path.join(casesDir, 'lib');

  if (!fs.existsSync(libDir)) return [];

  const files = fs.readdirSync(libDir).filter(f => f.endsWith('.mjs') || f.endsWith('.js'));
  return files.map(file => ({
    id: file,
    name: file,
    source: fs.readFileSync(path.join(libDir, file), 'utf-8'),
  }));
}

export async function overviewLoader() {
  const casesDir = resolveCasesDir();
  const projectRoot = path.dirname(casesDir);
  const candidates = [
    path.join(projectRoot, 'source', 'assets', 'overview.excalidraw'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        const data = JSON.parse(fs.readFileSync(p, 'utf-8'));
        return [{ id: 'overview', excalidrawScene: data, markdown: null }];
      } catch {}
    }
  }
  return [{ id: 'overview', excalidrawScene: null, markdown: null }];
}

export async function lessonsLoader() {
  const casesDir = resolveCasesDir();
  const projectRoot = path.dirname(casesDir);
  const metaPath = path.join(projectRoot, 'course.json');
  if (!fs.existsSync(metaPath)) return [];

  let raw: Record<string, unknown> = {};
  try { raw = JSON.parse(fs.readFileSync(metaPath, 'utf-8')); } catch { return []; }
  const lessons = Array.isArray(raw.lessons) ? raw.lessons : [];

  return lessons.map((l) => {
    const lesson = l as Record<string, any>;
    const api = lesson.api ?? null;
    const db = lesson.db ?? null;
    return {
      id: String(lesson.id ?? ''),
      views: lesson.views && typeof lesson.views === 'object' && !Array.isArray(lesson.views) ? lesson.views : undefined,
      api: api ? {
        method: String(api.method ?? ''),
        path: String(api.path ?? ''),
        auth: api.auth, surface: api.surface, section: api.section, status: api.status,
        query: api.query, requestNote: api.requestNote ?? (typeof api.request === 'string' ? api.request : undefined),
        responseNote: api.responseNote ?? (typeof api.response === 'string' ? api.response : undefined),
        requestExample: api.request && typeof api.request === 'object' ? api.request : undefined,
        responseExample: api.response && typeof api.response === 'object' ? api.response : undefined,
        requestSpecification: api.requestSpecification,
        completeExamples: Array.isArray(api.completeExamples) ? api.completeExamples : undefined,
      } : null,
      db: db ? {
        note: db.note, relations: db.relations,
        diagram: typeof db.diagram === 'string' ? db.diagram : null,
        tables: Array.isArray(db.tables) ? db.tables : undefined,
      } : null,
    };
  });
}

export async function courseMetaLoader() {
  const casesDir = resolveCasesDir();
  const projectRoot = path.dirname(casesDir);
  const metaPath = path.join(projectRoot, 'course.json');

  let raw: Record<string, unknown> = {};
  if (fs.existsSync(metaPath)) {
    try { raw = JSON.parse(fs.readFileSync(metaPath, 'utf-8')); } catch {}
  }

  const overviewEntry = (await overviewLoader())[0];
  let overviewMd: string | null = null;
  const overviewFile = typeof raw.overviewFile === 'string' ? raw.overviewFile : null;
  if (overviewFile) {
    const p = path.join(projectRoot, overviewFile);
    if (fs.existsSync(p)) {
      overviewMd = fs.readFileSync(p, 'utf-8');
    }
  }

  const deps = raw.runtimeDependencies;
  return [{
    id: 'meta',
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : '教学演示',
    description: typeof raw.description === 'string' ? raw.description : '',
    status: typeof raw.status === 'string' ? raw.status : '',
    overviewTitle: typeof raw.overviewTitle === 'string' && raw.overviewTitle.trim() ? raw.overviewTitle : '课程总览',
    overviewFile,
    excalidrawScene: overviewEntry.excalidrawScene,
    overviewMd,
    runtimeDependencies: deps && typeof deps === 'object' && !Array.isArray(deps)
      ? Object.fromEntries(Object.entries(deps).filter(([, v]) => typeof v === 'string'))
      : {},
  }];
}
