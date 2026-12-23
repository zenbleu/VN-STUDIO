import type { VNProject } from '../types/project';

const DB_NAME = 'vn-studio-db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const LS_FALLBACK_KEY = 'vn_studio_projects_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'metadata.id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readLocalStorageFallback(): VNProject[] {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStorageFallback(projects: VNProject[]): void {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(projects));
  } catch {
    // quota exceeded or unavailable; ignore gracefully
  }
}

export async function loadAllProjects(): Promise<{ projects: VNProject[]; engine: 'indexeddb' | 'localstorage' }> {
  try {
    const db = await openDB();
    const projects = await new Promise<VNProject[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return { projects, engine: 'indexeddb' };
  } catch {
    return { projects: readLocalStorageFallback(), engine: 'localstorage' };
  }
}

export async function saveProject(project: VNProject): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      store.put(project);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const existing = readLocalStorageFallback();
    const idx = existing.findIndex((p) => p.metadata.id === project.metadata.id);
    if (idx >= 0) existing[idx] = project;
    else existing.push(project);
    writeLocalStorageFallback(existing);
  }
}

export async function deleteProjectById(projectId: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      store.delete(projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const existing = readLocalStorageFallback().filter((p) => p.metadata.id !== projectId);
    writeLocalStorageFallback(existing);
  }
}

export function getActiveProjectKey(): string {
  return 'vn_studio_active_project_id';
}
