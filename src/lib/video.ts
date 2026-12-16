export type VideoSource =
  | { kind: "embed"; src: string }
  | { kind: "file"; src: string }
  | { kind: "link"; src: string };

export function learningAssetUrl(value: string): string | null {
  const url = value.trim();
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? url : null;
  } catch { return null; }
}

/** Turn an approved embed or a direct file URL into a browser media source. */
export function parseVideoUrl(value: string): VideoSource | null {
  const url = learningAssetUrl(value);
  if (!url) return null;
  const parsed = new URL(url, "https://local.invalid");
  const host = parsed.hostname.replace(/^www\./, "");
  if (host === "youtu.be" || host === "youtube.com" || host === "m.youtube.com") {
    const id = host === "youtu.be" ? parsed.pathname.slice(1)
      : parsed.searchParams.get("v") || parsed.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    if (id && /^[\w-]{11}$/.test(id)) return { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = parsed.pathname.match(/\/(?:video\/)?(\d+)(?:\/|$)/)?.[1];
    if (id) return { kind: "embed", src: `https://player.vimeo.com/video/${id}` };
  }
  return { kind: /\.(mp4|webm|ogg|mov)$/i.test(parsed.pathname) ? "file" : "link", src: url };
}
