export const lmsLinks = {
  path: (slug: string) => `/lms/paths/${encodeURIComponent(slug)}`,
  course: (slug: string, lessonId?: string | null, path?: string | null) =>
    `/lms/courses/${encodeURIComponent(slug)}${lessonId ? `/learn/${encodeURIComponent(lessonId)}` : ""}${path ? `?path=${encodeURIComponent(path)}` : ""}`,
  project: (slug: string, module?: string, path?: string | null) => {
    const query = new URLSearchParams();
    if (module) query.set("module", module);
    if (path) query.set("path", path);
    return `/lms/projects/${encodeURIComponent(slug)}${query.size ? `?${query}` : ""}`;
  },
  simulation: (slug: string, task?: string) =>
    `/lms/simulations/${encodeURIComponent(slug)}${task ? `?task=${encodeURIComponent(task)}` : ""}`,
  certification: (slug: string, section?: string) =>
    `/lms/certifications/${encodeURIComponent(slug)}${section && section !== "overview" ? `?section=${encodeURIComponent(section)}` : ""}`,
  verification: (code: string) => `/verify/certificates/${encodeURIComponent(code)}`,
  certificate: (code: string) => `/lms/certificates/${encodeURIComponent(code)}`,
};
