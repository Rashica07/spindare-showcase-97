// What the CMS says about the home page: which sections show, in what order, and their text.
//
// The CMS visual editor saves the home page as `{ blocks: [{ id, type, props, hidden? }] }`.
// Every section is optional: with no blocks the page shows its bundled copy, exactly as before.

export type HomeSection = "hero" | "work" | "services" | "process" | "funnel";
export type Movable = Exclude<HomeSection, "hero">;
export type Props = Record<string, unknown>;

/** The editor's section names -> this page's sections. */
export const BLOCK_TYPES: Record<string, HomeSection> = {
  "kiqa-hero": "hero",
  "kiqa-work": "work",
  "kiqa-services": "services",
  "kiqa-process": "process",
  "kiqa-funnel": "funnel",
};

/** Sections that can move or hide. The hero always opens the page. */
export const MOVABLE: Movable[] = ["work", "services", "process", "funnel"];

/** Every text field a section reads. The CMS editor must offer exactly these. */
export const HOME_FIELDS: Record<HomeSection, string[]> = {
  hero: ["available", "h1Line1", "h1Line2", "h1Line3", "h1Line4", "sub", "cta1", "cta2"],
  work: ["title", "projects"],
  services: ["title", "items"],
  process: ["steps"],
  funnel: ["title", "sub", "buttonLabel"],
};

export interface HomeLayout {
  /** Sections below the hero, in the order to show them. */
  order: Movable[];
  showHero: boolean;
  props: Partial<Record<HomeSection, Props>>;
}

const isObject = (v: unknown): v is Props => !!v && typeof v === "object" && !Array.isArray(v);

export function readHome(content: unknown): HomeLayout {
  const blocks = isObject(content) && Array.isArray(content.blocks) ? content.blocks : [];
  const known = blocks.filter((b): b is Props => isObject(b) && typeof b.type === "string" && b.type in BLOCK_TYPES);
  // Nothing from the editor yet: show everything, as bundled.
  if (known.length === 0) return { order: [...MOVABLE], showHero: true, props: {} };

  const props: HomeLayout["props"] = {};
  const order: Movable[] = [];
  let showHero = false;
  for (const block of known) {
    const section = BLOCK_TYPES[block.type as string];
    if (block.hidden === true || section in props) continue; // hidden, or a repeated section
    props[section] = isObject(block.props) ? block.props : {};
    if (section === "hero") showHero = true;
    else order.push(section);
  }
  // A section missing from the list was deleted in the editor.
  return { order, showHero, props };
}

/** A text field: the CMS value when it is a non-empty string, else the bundled one. */
export function text(props: Props | undefined, key: string, fallback: string): string {
  const v = props?.[key];
  return typeof v === "string" && v.trim() !== "" ? v : fallback;
}

/** A list of objects, or null when the CMS has none (then the bundled list shows). */
export function list(props: Props | undefined, key: string): Props[] | null {
  const v = props?.[key];
  if (!Array.isArray(v)) return null;
  const items = v.filter(isObject);
  return items.length > 0 ? items : null;
}

/** The tech names of a project card. */
export const stackOf = (props: Props | undefined, key: string): string[] => stack(props?.[key]);

/** Tech names: the editor stores a list, but a comma separated string is accepted too. */
export function stack(v: unknown): string[] {
  const parts = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  return parts.map((p) => String(p).trim()).filter(Boolean);
}
