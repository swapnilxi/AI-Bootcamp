"use client";

import { useSyncExternalStore, useCallback } from "react";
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

    // Fetch server simulations in background and merge
    fetch("/api/simulations")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.simulations && Array.isArray(data.simulations)) {
          const merged = [...memoryStore];
          for (const simulation of data.simulations) {
            if (!merged.some((project) => project.id === simulation.id || project.slug === simulation.slug)) {
              merged.push(simulation);
            }
          }
          if (merged.length > memoryStore.length) {
            memoryStore = merged;
            saveToStorage(memoryStore);
            notify();
          }
        }
      })
      .catch(() => {});
  }
}

// Listen to other tabs/windows updating localStorage
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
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

  toggleTask(projectIdOrSlug: string, taskIdOrTitle: string) {
    initStoreIfNeeded();
    memoryStore = memoryStore.map((proj) => {
      if (proj.id !== projectIdOrSlug && proj.slug !== projectIdOrSlug) return proj;
      const updatedTasks = proj.tasks.map((task) => {
        if (task.id === taskIdOrTitle || task.title === taskIdOrTitle) {
          return { ...task, completed: !task.completed };
        }
        return task;
      });
      return { ...proj, tasks: updatedTasks };
    });
    saveToStorage(memoryStore);
    notify();

    if (typeof window !== "undefined") {
      fetch(`/api/simulations/${projectIdOrSlug}/tasks`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: taskIdOrTitle }),
      }).catch(() => {});
    }
  },

  updateNotes(projectIdOrSlug: string, notes: string) {
    initStoreIfNeeded();
    memoryStore = memoryStore.map((proj) => {
      if (proj.id !== projectIdOrSlug && proj.slug !== projectIdOrSlug) return proj;
      return { ...proj, notes };
    });
    saveToStorage(memoryStore);
    notify();

    if (typeof window !== "undefined") {
      fetch(`/api/simulations/${projectIdOrSlug}/notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      }).catch(() => {});
    }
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
    saveToStorage(memoryStore);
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
    saveToStorage(memoryStore);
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
  const allProjects = useSyncExternalStore(
    simulationStore.subscribe,
    simulationStore.getSnapshot,
    simulationStore.getServerSnapshot
  );

  const projects = companyFilter && companyFilter !== "ALL"
    ? allProjects.filter((p) => p.company.toLowerCase() === companyFilter.toLowerCase())
    : allProjects;

  const toggleTask = useCallback((projectId: string, taskId: string) => {
    simulationStore.toggleTask(projectId, taskId);
  }, []);

  const updateNotes = useCallback((projectId: string, notes: string) => {
    simulationStore.updateNotes(projectId, notes);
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
  const allProjects = useSyncExternalStore(
    simulationStore.subscribe,
    simulationStore.getSnapshot,
    simulationStore.getServerSnapshot
  );

  const project = allProjects.find((p) => p.id === idOrSlug || p.slug === idOrSlug);

  const toggleTask = useCallback(
    (taskId: string) => {
      if (project) simulationStore.toggleTask(project.id, taskId);
    },
    [project]
  );

  const updateNotes = useCallback(
    (notes: string) => {
      if (project) simulationStore.updateNotes(project.id, notes);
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

