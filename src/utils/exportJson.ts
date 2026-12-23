import type { VNProject } from '../types/project';
import { createId } from './id';

export type ExportScope = 'complete' | 'outline' | 'characters' | 'worldbuilding' | 'script';

export function buildExportPayload(project: VNProject, scope: ExportScope): Record<string, unknown> {
  if (scope === 'outline') {
    return {
      format: 'vn-studio-outline',
      schemaVersion: project.metadata.schemaVersion,
      exportedAt: new Date().toISOString(),
      project_metadata: project.metadata,
      story_foundation: project.foundation,
      story_architecture: {
        chapters: project.chapters.map((c) => ({
          id: c.id,
          number: c.number,
          title: c.title,
          status: c.status,
          scenes: c.scenes.map((s) => ({ id: s.id, title: s.title, status: s.status, completed: s.completed })),
        })),
        nodes: project.architecture.nodes,
        edges: project.architecture.edges,
      },
      timeline: project.timeline,
    };
  }

  if (scope === 'characters') {
    return {
      format: 'vn-studio-characters',
      schemaVersion: project.metadata.schemaVersion,
      exportedAt: new Date().toISOString(),
      project_title: project.metadata.title,
      characters: {
        profiles: project.characters.profiles,
        relationships: project.characters.relationships,
        knowledge_records: project.characters.knowledgeRecords,
      },
    };
  }

  if (scope === 'worldbuilding') {
    return {
      format: 'vn-studio-worldbuilding',
      schemaVersion: project.metadata.schemaVersion,
      exportedAt: new Date().toISOString(),
      project_title: project.metadata.title,
      worldbuilding: {
        entries: project.worldbuilding,
        story_bible: project.storyBible,
      },
    };
  }

  if (scope === 'script') {
    return {
      format: 'vn-studio-script',
      schemaVersion: project.metadata.schemaVersion,
      exportedAt: new Date().toISOString(),
      project_title: project.metadata.title,
      variables: project.variables,
      assets_index: project.assets.map(({ dataUrl: _omit, ...rest }) => rest),
      script: {
        chapters: project.chapters,
      },
    };
  }

  // Complete Project JSON matching the exact 10-section spec
  return {
    format: 'vn-studio-project',
    schemaVersion: project.metadata.schemaVersion,
    exportedAt: new Date().toISOString(),
    project_metadata: project.metadata,
    story_foundation: project.foundation,
    story_architecture: {
      chapters: project.chapters.map((c) => ({
        id: c.id,
        number: c.number,
        title: c.title,
        summary: c.summary,
        status: c.status,
      })),
      scenes: project.chapters.flatMap((c) =>
        c.scenes.map((s) => ({
          id: s.id,
          chapterId: c.id,
          title: s.title,
          summary: s.summary,
          status: s.status,
          completed: s.completed,
        })),
      ),
      branches: project.architecture.edges.filter((e) => e.isBranch),
      nodes: project.architecture.nodes,
      edges: project.architecture.edges,
    },
    story_bible: project.storyBible,
    characters: {
      profiles: project.characters.profiles,
      relationships: project.characters.relationships,
      knowledge_records: project.characters.knowledgeRecords,
    },
    worldbuilding: {
      locations: project.worldbuilding.filter((w) =>
        ['Locations and places', 'Buildings and establishments', 'Schools and universities'].includes(w.category),
      ),
      organizations: project.worldbuilding.filter((w) =>
        ['Companies and organizations', 'Communities'].includes(w.category),
      ),
      institutions: project.worldbuilding.filter((w) =>
        ['Governments and institutions', 'Historical events', 'Cultural practices', 'Rules and systems'].includes(w.category),
      ),
      all_entries: project.worldbuilding,
    },
    timeline: project.timeline,
    variables: project.variables,
    assets: {
      backgrounds: project.assets.filter((a) => a.category === 'background'),
      sprites: project.assets.filter((a) => a.category === 'sprite'),
      cg: project.assets.filter((a) => a.category === 'cg'),
      audio: project.assets.filter((a) => ['bgm', 'sfx', 'voice'].includes(a.category)),
    },
    script: {
      chapters: project.chapters,
    },
  };
}

export function downloadJsonFile(payload: Record<string, unknown>, fileName: string): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface ImportResult {
  ok: true;
  project: VNProject;
  summary: string;
}

export interface ImportError {
  ok: false;
  error: string;
}

export function parseImportedProject(rawJson: string): ImportResult | ImportError {
  let data: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'JSON root must be an object.' };
    }
    data = parsed as Record<string, unknown>;
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please check the file contents.' };
  }

  const meta = (data.project_metadata ?? data.metadata) as Partial<VNProject['metadata']> | undefined;
  if (!meta || typeof meta.title !== 'string') {
    return {
      ok: false,
      error: 'Missing project metadata. Expected a Complete VN Studio Project JSON file.',
    };
  }

  const rawAssets = data.assets as
    | VNProject['assets']
    | { backgrounds?: VNProject['assets']; sprites?: VNProject['assets']; cg?: VNProject['assets']; audio?: VNProject['assets'] }
    | undefined;

  const normalizedAssets: VNProject['assets'] = Array.isArray(rawAssets)
    ? rawAssets
    : rawAssets
      ? [
          ...(rawAssets.backgrounds ?? []),
          ...(rawAssets.sprites ?? []),
          ...(rawAssets.cg ?? []),
          ...(rawAssets.audio ?? []),
        ]
      : [];

  const rawWorld = data.worldbuilding as
    | VNProject['worldbuilding']
    | { all_entries?: VNProject['worldbuilding']; locations?: VNProject['worldbuilding']; organizations?: VNProject['worldbuilding']; institutions?: VNProject['worldbuilding'] }
    | undefined;

  const normalizedWorld: VNProject['worldbuilding'] = Array.isArray(rawWorld)
    ? rawWorld
    : rawWorld?.all_entries
      ? rawWorld.all_entries
      : rawWorld
        ? [...(rawWorld.locations ?? []), ...(rawWorld.organizations ?? []), ...(rawWorld.institutions ?? [])]
        : [];

  const rawScript = data.script as { chapters?: VNProject['chapters'] } | undefined;
  const chapters = Array.isArray(rawScript?.chapters)
    ? rawScript!.chapters
    : Array.isArray(data.chapters)
      ? (data.chapters as VNProject['chapters'])
      : [];

  const rawChars = data.characters as {
    profiles?: VNProject['characters']['profiles'];
    relationships?: VNProject['characters']['relationships'];
    knowledge_records?: VNProject['characters']['knowledgeRecords'];
    knowledgeRecords?: VNProject['characters']['knowledgeRecords'];
  } | undefined;

  const rawArch = (data.story_architecture ?? data.architecture) as {
    nodes?: VNProject['architecture']['nodes'];
    edges?: VNProject['architecture']['edges'];
  } | undefined;

  const now = new Date().toISOString();
  const project: VNProject = {
    metadata: {
      id: createId('proj'), // fresh ID avoids overwriting existing projects silently
      schemaVersion: typeof meta.schemaVersion === 'string' ? meta.schemaVersion : '1.0.0',
      title: `${meta.title}`,
      subtitle: typeof meta.subtitle === 'string' ? meta.subtitle : '',
      author: typeof meta.author === 'string' ? meta.author : 'Imported Author',
      createdAt: typeof meta.createdAt === 'string' ? meta.createdAt : now,
      updatedAt: now,
      lastBackupAt: now,
      archived: Boolean(meta.archived),
      templateId: typeof meta.templateId === 'string' ? meta.templateId : 'imported',
      settings: {
        autosaveEnabled: meta.settings?.autosaveEnabled ?? true,
        defaultSpeakerColor: meta.settings?.defaultSpeakerColor ?? '#f2b6c6',
        aspectRatio: meta.settings?.aspectRatio ?? '16:9',
        targetEngine: meta.settings?.targetEngine ?? 'vn-studio-json',
        showDeveloperNotesInPreview: meta.settings?.showDeveloperNotesInPreview ?? false,
      },
    },
    foundation: (data.story_foundation ?? data.foundation ?? {
      alternativeTitle: '',
      genre: '',
      subgenre: '',
      themes: [],
      targetAudience: '',
      storyFormat: 'branching',
      estimatedChapters: Math.max(1, chapters.length),
      premise: {
        whatHappened: '',
        whoIsInvolved: '',
        whatTheyWant: '',
        mainConflict: '',
        stakes: '',
        possibleResolution: '',
      },
      unresolvedIdeas: [],
    }) as VNProject['foundation'],
    architecture: {
      nodes: Array.isArray(rawArch?.nodes) ? rawArch!.nodes : [],
      edges: Array.isArray(rawArch?.edges) ? rawArch!.edges : [],
    },
    storyBible: Array.isArray(data.story_bible)
      ? (data.story_bible as VNProject['storyBible'])
      : Array.isArray(data.storyBible)
        ? (data.storyBible as VNProject['storyBible'])
        : [],
    characters: {
      profiles: Array.isArray(rawChars?.profiles) ? rawChars!.profiles : [],
      relationships: Array.isArray(rawChars?.relationships) ? rawChars!.relationships : [],
      knowledgeRecords: Array.isArray(rawChars?.knowledge_records)
        ? rawChars!.knowledge_records
        : Array.isArray(rawChars?.knowledgeRecords)
          ? rawChars!.knowledgeRecords
          : [],
    },
    worldbuilding: normalizedWorld,
    timeline: Array.isArray(data.timeline) ? (data.timeline as VNProject['timeline']) : [],
    variables: Array.isArray(data.variables) ? (data.variables as VNProject['variables']) : [],
    assets: normalizedAssets,
    chapters,
  };

  const sceneCount = chapters.reduce((acc, c) => acc + c.scenes.length, 0);
  return {
    ok: true,
    project,
    summary: `Imported "${project.metadata.title}" (${chapters.length} chapters, ${sceneCount} scenes, ${project.characters.profiles.length} characters).`,
  };
}
