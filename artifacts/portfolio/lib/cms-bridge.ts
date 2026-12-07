// Talk between this site and the CMS visual editor that shows it in an iframe.
// Nothing here runs for normal visitors: it needs `?cmsEdit=<editor origin>` and a parent window.

export const MSG = {
  ready: "NOVUS_EDIT_READY",
  draft: "NOVUS_DRAFT",
  select: "NOVUS_SELECT",
  edit: "NOVUS_EDIT",
  highlight: "NOVUS_HIGHLIGHT",
} as const;

/** The editor's origin when this page is shown inside it, else null. */
export function editorOrigin(search: string, inFrame: boolean): string | null {
  if (!inFrame) return null;
  const raw = new URLSearchParams(search).get("cmsEdit");
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}

export interface CmsPath {
  block: string;
  key: string;
  /** For list fields: item index and the field inside the item. */
  item?: { index: number; key: string };
}

/** "kiqa-work.projects.1.name" -> { block, key: "projects", item: { index: 1, key: "name" } } */
export function parsePath(path: string | null | undefined): CmsPath | null {
  if (!path) return null;
  const parts = path.split(".");
  if (parts.length === 2 && parts[0] && parts[1]) return { block: parts[0], key: parts[1] };
  if (parts.length === 4 && parts[0] && parts[1] && /^\d+$/.test(parts[2]) && parts[3]) {
    return { block: parts[0], key: parts[1], item: { index: Number(parts[2]), key: parts[3] } };
  }
  return null;
}

/** The blocks of a draft message, or null when it is not usable. */
export function draftBlocks(data: unknown): unknown[] | null {
  if (!data || typeof data !== "object") return null;
  const d = data as { type?: unknown; blocks?: unknown };
  return d.type === MSG.draft && Array.isArray(d.blocks) ? d.blocks : null;
}
