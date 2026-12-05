// The store's live catalogue: seed data from src/data/products.ts merged with the edits
// the admin made in this browser.
import {
  allPhotoPaths,
  CATEGORIES,
  photoSlots,
  PRODUCTS,
  type Category,
  type CategoryId,
  type Product,
  type TypeDef,
} from "@/data/products";
import { createLocalStore } from "@/lib/localStore";

export interface CatalogueOverrides {
  /** Edited seed products and products the admin added, by slug. */
  edited: Record<string, Product>;
  /** Slugs of seed products the admin deleted. */
  deleted: string[];
  /** Types the admin added, per category. */
  types: Partial<Record<CategoryId, TypeDef[]>>;
}

export interface Catalogue {
  /** Every product, hidden ones included (admin). */
  all: Product[];
  /** Active products only (store). */
  products: Product[];
  categories: Category[];
  /** Any product, hidden or not. */
  getProduct(slug: string): Product | undefined;
  /** A product the store may show. */
  getStoreProduct(slug: string): Product | undefined;
  getCategory(id: string): Category | undefined;
}

export const NO_OVERRIDES: CatalogueOverrides = { edited: {}, deleted: [], types: {} };

export function isActive(p: Product): boolean {
  return p.status !== "hidden";
}

export function mergeCatalogue(o: CatalogueOverrides): Catalogue {
  const deleted = new Set(o.deleted);
  const seedSlugs = new Set(PRODUCTS.map((p) => p.slug));
  const all = [
    ...PRODUCTS.filter((p) => !deleted.has(p.slug)).map((p) => o.edited[p.slug] ?? p),
    ...Object.values(o.edited).filter((p) => !seedSlugs.has(p.slug)),
  ];
  const products = all.filter(isActive);
  const categories = CATEGORIES.map((c) => ({ ...c, types: [...c.types, ...(o.types[c.id] ?? [])] }));
  return {
    all,
    products,
    categories,
    getProduct: (slug) => all.find((p) => p.slug === slug),
    getStoreProduct: (slug) => products.find((p) => p.slug === slug),
    getCategory: (id) => categories.find((c) => c.id === id),
  };
}

/** Save an added or edited product. `originalSlug` is set when an existing product was edited. */
export function withProduct(
  o: CatalogueOverrides,
  product: Product,
  originalSlug?: string,
  newType?: TypeDef | null,
): CatalogueOverrides {
  let next = o;
  if (originalSlug && originalSlug !== product.slug) next = withoutProduct(next, originalSlug);
  const types = { ...next.types };
  if (newType) {
    const known = [
      ...(CATEGORIES.find((c) => c.id === product.category)?.types ?? []),
      ...(types[product.category] ?? []),
    ];
    if (!known.some((t) => t.id === newType.id)) {
      types[product.category] = [...(types[product.category] ?? []), newType];
    }
  }
  return {
    edited: { ...next.edited, [product.slug]: product },
    deleted: next.deleted.filter((s) => s !== product.slug),
    types,
  };
}

export function withoutProduct(o: CatalogueOverrides, slug: string): CatalogueOverrides {
  const edited = { ...o.edited };
  delete edited[slug];
  const isSeed = PRODUCTS.some((p) => p.slug === slug);
  return {
    ...o,
    edited,
    deleted: isSeed && !o.deleted.includes(slug) ? [...o.deleted, slug] : o.deleted,
  };
}

/** Photo files that ship with the store. */
const SEED_PHOTOS = new Set(PRODUCTS.flatMap(allPhotoPaths));

/** A slot has a photo when the admin uploaded one or the file ships with the store. */
export function hasPhoto(path: string, uploaded: Record<string, string>): boolean {
  return Boolean(uploaded[path]) || SEED_PHOTOS.has(path);
}

/** Slots still without a photo. A product can only be Active when this is empty. */
export function missingPhotos(p: Product, uploaded: Record<string, string>) {
  return photoSlots(p).filter((s) => !hasPhoto(s.path, uploaded));
}

export const SEED_CATALOGUE = mergeCatalogue(NO_OVERRIDES);

export const catalogueStore = createLocalStore<CatalogueOverrides>("pp-catalogue-v1", NO_OVERRIDES);

let memoFor: CatalogueOverrides = NO_OVERRIDES;
let memo: Catalogue = SEED_CATALOGUE;

/** The merged catalogue. Seed data on the server and until the page is interactive. */
export function useCatalogue(): Catalogue {
  const overrides = catalogueStore.use();
  if (overrides !== memoFor) {
    memoFor = overrides;
    memo = mergeCatalogue(overrides);
  }
  return memo;
}
