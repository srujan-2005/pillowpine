import { createFileRoute, Link, notFound, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";

import { Button } from "@/components/Button";
import { ProductCard } from "@/components/ProductCard";
import { fromPrice } from "@/data/offers";
import { Swatch } from "@/components/Swatch";
import { COLOURS, getCategory, MATERIALS, type Category, type Product } from "@/data/products";
import { useCatalogue } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

// 0 means "no limit" for min and max.
const searchDefaults = {
  q: "",
  type: [] as string[],
  sort: "featured",
  min: 0,
  max: 0,
  material: [] as string[],
  colour: [] as string[],
};

// zod v4 schemas are Standard Schema, so the router takes them directly; .catch() resets a
// malformed URL value to its default instead of failing the page.
const searchSchema = z.object({
  q: z.string().default("").catch(""),
  type: z.array(z.string()).default([]).catch([]),
  sort: z.string().default("featured").catch("featured"),
  min: z.number().default(0).catch(0),
  max: z.number().default(0).catch(0),
  material: z.array(z.string()).default([]).catch([]),
  colour: z.array(z.string()).default([]).catch([]),
});

function categoryTitle(category: string) {
  return category === "all" ? "All products" : (getCategory(category)?.name ?? "Products");
}

export const Route = createFileRoute("/category/$category")({
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams(searchDefaults)] },
  loader: ({ params }) => {
    if (params.category !== "all" && !getCategory(params.category)) throw notFound();
    return { title: categoryTitle(params.category) };
  },
  head: ({ loaderData }) => {
    const title = `${loaderData?.title ?? "Products"} — Pillow & Pine`;
    const description = "Furniture sold directly from our workshop in Bengaluru.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CategoryPage,
});

const SORTS = [
  { id: "featured", name: "Featured" },
  { id: "price-asc", name: "Price low–high" },
  { id: "price-desc", name: "Price high–low" },
];

function matchesQuery(p: Product, q: string, categories: Category[]) {
  if (!q) return true;
  const category = categories.find((c) => c.id === p.category);
  const haystack = [
    p.name,
    category?.name ?? "",
    ...(category?.types.filter((t) => p.typeIds.includes(t.id)).map((t) => t.name) ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word) || haystack.includes(word.replace(/s$/, "")));
}

function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

const FILTER_HEADING = "text-label mb-3";
const CHECK_ROW = "flex cursor-pointer items-center gap-2 py-1 text-small";

function CategoryPage() {
  const { category } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { products: PRODUCTS, categories: CATEGORIES, getCategory: liveCategory } = useCatalogue();
  const current = liveCategory(category);
  const title = categoryTitle(category);

  const typeOptions = current
    ? current.types
    : CATEGORIES.flatMap((c) => c.types);

  const products = PRODUCTS.filter((p) => {
    if (current && p.category !== current.id) return false;
    if (search.type.length > 0 && !p.typeIds.some((t) => search.type.includes(t))) return false;
    if (!matchesQuery(p, search.q, CATEGORIES)) return false;
    if (search.min > 0 && fromPrice(p) < search.min) return false;
    if (search.max > 0 && fromPrice(p) > search.max) return false;
    if (
      search.material.length > 0 &&
      !p.finishes.some((f) => f.materials.some((m) => search.material.includes(m)))
    )
      return false;
    if (
      search.colour.length > 0 &&
      !p.finishes.some((f) => f.colours.some((c) => search.colour.includes(c)))
    )
      return false;
    return true;
  });
  if (search.sort === "price-asc") products.sort((a, b) => fromPrice(a) - fromPrice(b));
  if (search.sort === "price-desc") products.sort((a, b) => fromPrice(b) - fromPrice(a));

  const setType = (type: string[]) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, type }), replace: true, resetScroll: false });
  const setMaterial = (material: string[]) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, material }), replace: true, resetScroll: false });
  const setColour = (colour: string[]) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, colour }), replace: true, resetScroll: false });
  const setSort = (sort: string) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, sort }), replace: true, resetScroll: false });
  const setPrice = (key: "min" | "max", raw: string) => {
    const n = Number(raw);
    const value = Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
    void navigate({
      to: ".",
      search: (prev) => (key === "min" ? { ...prev, min: value } : { ...prev, max: value }),
      replace: true,
      resetScroll: false,
    });
  };
  const clearAll = () => void navigate({ to: ".", search: {}, replace: true, resetScroll: false });

  const chip = (selected: boolean) =>
    cn(
      "cursor-pointer rounded-btn border px-4 py-2 text-small transition-colors duration-150",
      selected ? "border-pine text-pine" : "border-line text-ink hover:border-pine",
    );

  return (
    <div className="container-page mt-8">
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link to="/" className="transition-colors duration-150 hover:text-pine">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span>{title}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-h1">{title}</h1>
          <p className="mt-2 text-small text-muted" data-testid="product-count">
            {products.length} {products.length === 1 ? "product" : "products"}
            {search.q ? ` for “${search.q}”` : ""}
          </p>
        </div>
        <label className="flex items-center gap-3 text-small">
          <span className="text-muted">Sort</span>
          <select
            value={SORTS.some((s) => s.id === search.sort) ? search.sort : "featured"}
            onChange={(e) => setSort(e.target.value)}
            className="h-10 cursor-pointer rounded-btn border border-line bg-white px-3 text-small transition-colors duration-150 focus:border-pine focus:outline-hidden"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {current ? (
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className={chip(search.type.length === 0)} onClick={() => setType([])}>
            All
          </button>
          {current.types.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={search.type.length === 1 && search.type[0] === t.id}
              className={chip(search.type.length === 1 && search.type[0] === t.id)}
              onClick={() => setType([t.id])}
            >
              {t.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-10 grid grid-cols-1 gap-12 md:grid-cols-[260px_minmax(0,1fr)]">
        <aside
          aria-label="Filters"
          className="space-y-8 pr-2 md:sticky md:top-[calc(var(--header-h)+24px)] md:max-h-[calc(100vh-var(--header-h)-48px)] md:self-start md:overflow-y-auto"
        >
          <div>
            <div className={FILTER_HEADING}>Category</div>
            <ul className="text-small">
              {[{ id: "all", name: "All" }, ...CATEGORIES].map((c) => (
                <li key={c.id}>
                  <Link
                    to="/category/$category"
                    params={{ category: c.id }}
                    className={cn(
                      "block py-1 transition-colors duration-150 hover:text-pine",
                      c.id === category && "font-medium text-pine",
                    )}
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className={FILTER_HEADING}>Type</div>
            {typeOptions.map((t) => (
              <label key={t.id} className={CHECK_ROW}>
                <input
                  type="checkbox"
                  className="size-4 accent-pine"
                  checked={search.type.includes(t.id)}
                  onChange={() => setType(toggle(search.type, t.id))}
                />
                {t.name}
              </label>
            ))}
          </div>

          <div>
            <div className={FILTER_HEADING}>Price</div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="Min"
                aria-label="Minimum price"
                value={search.min > 0 ? search.min : ""}
                onChange={(e) => setPrice("min", e.target.value)}
                className="h-10 w-full min-w-0 rounded-btn border border-line bg-white px-3 text-small focus:border-pine focus:outline-hidden"
              />
              <span className="text-muted">–</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="Max"
                aria-label="Maximum price"
                value={search.max > 0 ? search.max : ""}
                onChange={(e) => setPrice("max", e.target.value)}
                className="h-10 w-full min-w-0 rounded-btn border border-line bg-white px-3 text-small focus:border-pine focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <div className={FILTER_HEADING}>Material</div>
            {MATERIALS.map((m) => (
              <label key={m} className={CHECK_ROW}>
                <input
                  type="checkbox"
                  className="size-4 accent-pine"
                  checked={search.material.includes(m)}
                  onChange={() => setMaterial(toggle(search.material, m))}
                />
                {m}
              </label>
            ))}
          </div>

          <div>
            <div className={FILTER_HEADING}>Colour</div>
            <div className="flex flex-wrap gap-3 p-1">
              {COLOURS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.name}
                  aria-label={c.name}
                  aria-pressed={search.colour.includes(c.id)}
                  onClick={() => setColour(toggle(search.colour, c.id))}
                  className="flex cursor-pointer rounded-full"
                >
                  <Swatch colours={[c.hex]} size={24} selected={search.colour.includes(c.id)} />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={clearAll}
            className="cursor-pointer border-b border-ink text-small transition-colors duration-150 hover:border-pine hover:text-pine"
          >
            Clear all
          </button>
        </aside>

        <div>
          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-8 gap-y-12 lg:grid-cols-3">
              {products.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          ) : (
            <div className="py-16">
              <p>No products match these filters.</p>
              <Button variant="outline" className="mt-6" onClick={clearAll}>
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
