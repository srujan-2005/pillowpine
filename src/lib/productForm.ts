// The admin's product form: catalogue product ↔ editable draft, and the rules a draft must pass.
import {
  OPTION_PARAMS,
  type CategoryId,
  type DiagramKind,
  type Finish,
  type OptionGroup,
  type OptionParam,
  type Product,
  type TypeDef,
} from "@/data/products";

export interface FinishDraft {
  id: string;
  label: string;
  colour1: string;
  /** Empty for a single-colour swatch. */
  colour2: string;
  delta: string;
}

export interface ChoiceDraft {
  id: string;
  label: string;
  delta: string;
}

export interface OptionDraft {
  /** The group's id for an existing option; empty for one being added. */
  id: string;
  label: string;
  choices: ChoiceDraft[];
}

export interface ProductDraft {
  name: string;
  slug: string;
  category: CategoryId;
  /** A type id of the category, or NEW_TYPE. */
  typeId: string;
  /** Name of the type being added when typeId is NEW_TYPE. */
  newType: string;
  shortDescription: string;
  /** Materials & care, one per line. */
  care: string;
  basePrice: string;
  w: string;
  d: string;
  h: string;
  finishes: FinishDraft[];
  options: OptionDraft[];
  status: "active" | "hidden";
}

export const NEW_TYPE = "__new__";

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function emptyDraft(category: CategoryId, typeId: string): ProductDraft {
  return {
    name: "",
    slug: "",
    category,
    typeId,
    newType: "",
    shortDescription: "",
    care: "",
    basePrice: "",
    w: "",
    d: "",
    h: "",
    finishes: [{ id: "", label: "", colour1: "#CFC3AE", colour2: "", delta: "0" }],
    options: [],
    // A new product has no photos yet, so it starts hidden.
    status: "hidden",
  };
}

export function toDraft(p: Product): ProductDraft {
  return {
    name: p.name,
    slug: p.slug,
    category: p.category,
    typeId: p.typeIds[0] ?? "",
    newType: "",
    shortDescription: p.shortDescription,
    care: p.materialsAndCare.join("\n"),
    basePrice: String(p.basePrice),
    w: String(p.dims.w),
    d: String(p.dims.d),
    h: String(p.dims.h),
    finishes: p.finishes.map((f) => ({
      id: f.id,
      label: f.name,
      colour1: f.swatch[0] ?? "",
      colour2: f.swatch[1] ?? "",
      delta: String(f.delta),
    })),
    options: p.options.map((g) => ({
      id: g.id,
      label: g.label,
      choices: g.choices.map((c) => ({ id: c.id, label: c.name, delta: String(c.delta) })),
    })),
    status: p.status === "hidden" ? "hidden" : "active",
  };
}

function num(text: string): number {
  const n = Number(text.trim());
  return Number.isFinite(n) ? Math.round(n) : 0;
}

/** The dimension drawing a category and type get. */
export function diagramFor(category: CategoryId, typeId: string): DiagramKind {
  switch (category) {
    case "sofas":
      return typeId === "l-shape" ? "l-shape" : "sofa";
    case "beds":
      return "bed";
    case "tables":
      return typeId === "coffee-table" ? "coffee" : "desk";
    case "chairs":
      return typeId === "lounge-chair" ? "lounge" : "office-chair";
    case "recliners":
      return "recliner";
  }
}

/** The address-bar name of a new option: its own name when the store knows it, else "option". */
function paramFor(label: string, taken: string[]): OptionParam {
  const own = OPTION_PARAMS.find((p) => p === slugify(label));
  return own && !taken.includes(own) ? own : "option";
}

/** The product a draft describes. Fields the form does not show are kept from `original`. */
export function fromDraft(
  d: ProductDraft,
  original?: Product,
): { product: Product; newType: TypeDef | null } {
  const adding = d.typeId === NEW_TYPE;
  const typeId = adding ? slugify(d.newType) : d.typeId;
  const sameType =
    original !== undefined && original.category === d.category && original.typeIds[0] === typeId;

  const finishes: Finish[] = d.finishes.map((f) => {
    const before = original?.finishes.find((x) => x.id === f.id.trim());
    return {
      id: f.id.trim(),
      name: f.label.trim(),
      swatch: [f.colour1.trim(), ...(f.colour2.trim() ? [f.colour2.trim()] : [])],
      delta: num(f.delta),
      materials: before?.materials ?? [],
      colours: before?.colours ?? [],
    };
  });

  const taken = d.options.map((o) => o.id).filter(Boolean);
  const options: OptionGroup[] = d.options.map((o) => {
    const before = original?.options.find((g) => g.id === o.id);
    return {
      ...(before?.beforeFinish ? { beforeFinish: true } : {}),
      id: before?.id ?? paramFor(o.label, taken),
      label: o.label.trim(),
      inPhoto: before?.inPhoto ?? true,
      choices: o.choices.map((c) => {
        const was = before?.choices.find((x) => x.id === c.id.trim());
        return {
          ...(was?.detail ? { detail: was.detail } : {}),
          ...(was?.dims ? { dims: was.dims } : {}),
          id: c.id.trim(),
          name: c.label.trim(),
          delta: num(c.delta),
        };
      }),
    };
  });

  const slug = d.slug.trim();
  const photoBase =
    original && original.slug !== slug ? (original.photoBase ?? original.slug) : original?.photoBase;

  const product: Product = {
    slug,
    name: d.name.trim(),
    category: d.category,
    // A product listed under several types (the bed, the recliner) keeps them unless its type changes.
    typeIds: sameType && original ? original.typeIds : [typeId],
    basePrice: num(d.basePrice),
    shortDescription: d.shortDescription.trim(),
    materialsAndCare: d.care
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean),
    finishes,
    options,
    dims: { w: num(d.w), d: num(d.d), h: num(d.h) },
    diagram: sameType && original ? original.diagram : diagramFor(d.category, typeId),
    status: d.status,
    ...(sameType && original?.typeGroup && options.some((g) => g.id === original.typeGroup)
      ? { typeGroup: original.typeGroup }
      : {}),
    ...(original?.seat ? { seat: original.seat } : {}),
    ...(photoBase ? { photoBase } : {}),
  };

  return { product, newType: adding ? { id: typeId, name: d.newType.trim() } : null };
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-f]{6}$/i;

function duplicates(ids: string[]): boolean {
  return new Set(ids).size !== ids.length;
}

/** Everything wrong with a draft, as sentences for the admin; empty when it can be saved. */
export function validateDraft(d: ProductDraft, takenSlugs: string[]): string[] {
  const errors: string[] = [];
  if (d.name.trim() === "") errors.push("Enter a name.");
  if (!ID.test(d.slug.trim())) errors.push("The slug may only use small letters, numbers and hyphens.");
  else if (takenSlugs.includes(d.slug.trim())) errors.push("Another product already uses this slug.");
  if (d.typeId === NEW_TYPE ? slugify(d.newType) === "" : d.typeId === "") errors.push("Choose a type.");
  if (d.shortDescription.trim() === "") errors.push("Enter a short description.");
  if (num(d.basePrice) <= 0) errors.push("Enter a base price.");
  if (num(d.w) <= 0 || num(d.d) <= 0 || num(d.h) <= 0) errors.push("Enter W, D and H in cm.");

  if (d.finishes.length === 0) errors.push("Add at least one finish.");
  if (d.finishes.some((f) => !ID.test(f.id.trim()) || f.label.trim() === ""))
    errors.push("Every finish needs an id (small letters, numbers, hyphens) and a label.");
  if (duplicates(d.finishes.map((f) => f.id.trim()))) errors.push("Two finishes have the same id.");
  if (
    d.finishes.some(
      (f) => !HEX.test(f.colour1.trim()) || (f.colour2.trim() !== "" && !HEX.test(f.colour2.trim())),
    )
  )
    errors.push("Swatch colours must look like #CFC3AE.");

  for (const o of d.options) {
    const name = o.label.trim() || "The option";
    if (o.label.trim() === "") errors.push("Enter the option name.");
    if (o.choices.length === 0) errors.push(`${name} needs at least one choice.`);
    if (o.choices.some((c) => !ID.test(c.id.trim()) || c.label.trim() === ""))
      errors.push(`Every choice of ${name} needs an id (small letters, numbers, hyphens) and a label.`);
    if (duplicates(o.choices.map((c) => c.id.trim()))) errors.push(`Two choices of ${name} have the same id.`);
  }
  return errors;
}
