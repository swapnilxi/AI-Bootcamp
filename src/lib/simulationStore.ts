"use client";

import { useSyncExternalStore, useCallback, useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  COMPANY_SIMULATIONS,
  type CompanySimulationProject,
  type SimulationCompany,
} from "@/data/companySimulations";

const STORAGE_KEY = "ai_bootcamp_company_simulations_v1";

type Listener = () => void;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  });
}

/**
 * In-memory state of simulations.
 * Initializes from COMPANY_SIMULATIONS and merges any stored overrides from localStorage.
 */
let memoryStore: CompanySimulationProject[] = [...COMPANY_SIMULATIONS];
let isHydrated = false;
let identity: string | null | undefined;
let refreshVersion = 0;

function loadFromStorage(): CompanySimulationProject[] {
  if (typeof window === "undefined") return COMPANY_SIMULATIONS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return COMPANY_SIMULATIONS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return COMPANY_SIMULATIONS;

    // Merge with canonical list to preserve all base fields
    const baseMerged = COMPANY_SIMULATIONS.map((base) => {
      const match = parsed.find(
        (p: CompanySimulationProject) => p.id === base.id || p.slug === base.slug
      );
      if (!match) return base;
      return {
        ...base,
        ...match,
        // merge tasks by id/title
        tasks: base.tasks.map((bt) => {
          const matchedTask = match.tasks?.find(
            (mt: { id?: string; title: string; completed?: boolean }) =>
              mt.id === bt.id || mt.title === bt.title
          );
          return matchedTask ? { ...bt, completed: !!matchedTask.completed } : bt;
        }),
      };
    });

    // Also preserve any custom simulation projects added by instructors
    const customProjects = parsed.filter(
      (p: CompanySimulationProject) =>
        !COMPANY_SIMULATIONS.some((b) => b.id === p.id || b.slug === p.slug)
    );

    return [...baseMerged, ...customProjects];
  } catch {
    return COMPANY_SIMULATIONS;
  }
}

function saveToStorage(state: CompanySimulationProject[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // quota exceeded or storage disabled
  }
}

function initStoreIfNeeded() {
  if (!isHydrated && typeof window !== "undefined") {
    memoryStore = loadFromStorage();
    isHydrated = true;

    void refresh();
  }
}

async function refresh() {
  const version = ++refreshVersion;
  try {
    const response = await fetch("/api/simulations");
    if (!response.ok || version !== refreshVersion) return;
    const { simulations, signedIn } = await response.json() as { simulations: CompanySimulationProject[]; signedIn: boolean };
    if (version !== refreshVersion) return;
    const local = signedIn ? [] : loadFromStorage();
    memoryStore = simulations.map((project) => {
      const saved = local.find((item) => item.slug === project.slug);
      return saved ? { ...project, notes: saved.notes, tasks: project.tasks.map((task) => ({ ...task, completed: !!saved.tasks.find((item) => item.id === task.id)?.completed })) } : project;
    });
    if (!signedIn) memoryStore.push(...local.filter((item) => !memoryStore.some((project) => project.slug === item.slug)));
    notify();
  } catch {
    // Keep the last successful view when the network is unavailable.
  }
}

function useSimulationIdentity() {
  const { data, status } = useSession();
  const userId = data?.user?.id ?? null;
  useEffect(() => {
    if (status === "loading" || identity === userId) return;
    identity = userId;
    memoryStore = userId ? COMPANY_SIMULATIONS : loadFromStorage();
    notify();
    void refresh();
  }, [status, userId]);
}

// Listen to other tabs/windows updating localStorage
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY && !identity) {
      memoryStore = loadFromStorage();
      notify();
    }
  });
}

/**
 * Shared store actions - ALL reads and writes route through here.
 */
export const simulationStore = {
  getProjects(): CompanySimulationProject[] {
    initStoreIfNeeded();
    return memoryStore;
  },

  getProject(idOrSlug: string): CompanySimulationProject | undefined {
    initStoreIfNeeded();
    return memoryStore.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
  },

  refresh,

  async toggleTask(projectIdOrSlug: string, taskIdOrTitle: string) {
    initStoreIfNeeded();
    const project = this.getProject(projectIdOrSlug);
    const task = project?.tasks.find((item) => item.id === taskIdOrTitle || item.title === taskIdOrTitle);
    if (!project || !task) return false;
    const completed = !task.completed;
    if (identity) {
      try {
        const response = await fetch(`/api/simulations/${encodeURIComponent(project.slug)}/tasks`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: task.id, completed }),
        });
        if (!response.ok) return false;
        await refresh();
        return true;
      } catch { return false; }
    }
    memoryStore = memoryStore.map((item) => item.slug === project.slug
      ? { ...item, tasks: item.tasks.map((entry) => entry.id === task.id ? { ...entry, completed } : entry) }
      : item);
    saveToStorage(memoryStore);
    notify();
    return true;
  },

  async updateNotes(projectIdOrSlug: string, notes: string) {
    initStoreIfNeeded();
    const project = this.getProject(projectIdOrSlug);
    if (!project) return false;
    if (identity) {
      try {
        const response = await fetch(`/api/simulations/${encodeURIComponent(project.slug)}/notes`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        });
        if (!response.ok) return false;
        await refresh();
        return true;
      } catch { return false; }
    }
    memoryStore = memoryStore.map((item) => item.slug === project.slug ? { ...item, notes } : item);
    saveToStorage(memoryStore);
    notify();
    return true;
  },

  addProject(project: CompanySimulationProject) {
    initStoreIfNeeded();
    const existingIndex = memoryStore.findIndex(
      (p) => p.id === project.id || p.slug === project.slug
    );
    if (existingIndex >= 0) {
      memoryStore = memoryStore.map((existing, index) =>
        index === existingIndex ? { ...existing, ...project } : existing
      );
    } else {
      memoryStore = [project, ...memoryStore];
    }
    if (!identity) saveToStorage(memoryStore);
    notify();

    if (typeof window !== "undefined") {
      fetch("/api/simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(project),
      }).catch(() => {});
    }
  },

  updateProject(
    projectIdOrSlug: string,
    updates: Partial<Omit<CompanySimulationProject, "id">>
  ) {
    initStoreIfNeeded();
    memoryStore = memoryStore.map((proj) => {
      if (proj.id !== projectIdOrSlug && proj.slug !== projectIdOrSlug) return proj;
      return { ...proj, ...updates };
    });
    if (!identity) saveToStorage(memoryStore);
    notify();
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getSnapshot(): CompanySimulationProject[] {
    initStoreIfNeeded();
    return memoryStore;
  },

  getServerSnapshot(): CompanySimulationProject[] {
    return COMPANY_SIMULATIONS;
  },
};

/**
 * React hook to consume Company Simulations.
 * Reacts instantly to any change across paths, projects, or detail pages.
 */
export function useCompanySimulations(companyFilter?: SimulationCompany | "ALL") {
  useSimulationIdentity();
  const allProjects = useSyncExternalStore(
    simulationStore.subscribe,
    simulationStore.getSnapshot,
    simulationStore.getServerSnapshot
  );

  const projects = companyFilter && companyFilter !== "ALL"
    ? allProjects.filter((p) => p.company.toLowerCase() === companyFilter.toLowerCase())
    : allProjects;

  const toggleTask = useCallback((projectId: string, taskId: string) => {
    return simulationStore.toggleTask(projectId, taskId);
  }, []);

  const updateNotes = useCallback((projectId: string, notes: string) => {
    return simulationStore.updateNotes(projectId, notes);
  }, []);

  const updateProject = useCallback(
    (projectId: string, updates: Partial<CompanySimulationProject>) => {
      simulationStore.updateProject(projectId, updates);
    },
    []
  );

  return {
    projects,
    allProjects,
    toggleTask,
    updateNotes,
    updateProject,
  };
}

/**
 * React hook for a single simulation project by id or slug.
 */
export function useSimulationProject(idOrSlug: string) {
  useSimulationIdentity();
  const allProjects = useSyncExternalStore(
    simulationStore.subscribe,
    simulationStore.getSnapshot,
    simulationStore.getServerSnapshot
  );

  const project = allProjects.find((p) => p.id === idOrSlug || p.slug === idOrSlug);

  const toggleTask = useCallback(
    (taskId: string) => {
      return project ? simulationStore.toggleTask(project.id, taskId) : Promise.resolve(false);
    },
    [project]
  );

  const updateNotes = useCallback(
    (notes: string) => {
      return project ? simulationStore.updateNotes(project.id, notes) : Promise.resolve(false);
    },
    [project]
  );

  const updateProject = useCallback(
    (updates: Partial<CompanySimulationProject>) => {
      if (project) simulationStore.updateProject(project.id, updates);
    },
    [project]
  );

  const completedCount = project ? project.tasks.filter((t) => t.completed).length : 0;
  const totalTasks = project ? project.tasks.length : 0;
  const progressPercent = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  return {
    project,
    toggleTask,
    updateNotes,
    updateProject,
    completedCount,
    totalTasks,
    progressPercent,
  };
}

