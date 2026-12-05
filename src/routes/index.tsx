import { createFileRoute, Link } from "@tanstack/react-router";

import { HeroCarousel } from "@/components/HeroCarousel";
import { ProductCard } from "@/components/ProductCard";
import { ProductPhoto } from "@/components/ProductPhoto";
import { BESTSELLER_SLUGS, TYPE_TILES, type Product } from "@/data/products";
import { useCatalogue } from "@/lib/catalogue";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pillow & Pine — Furniture, without the markup." },
      {
        name: "description",
        content:
          "Made in our workshop, delivered to your home. No showrooms, no distributors, no middle man.",
      },
      { property: "og:title", content: "Pillow & Pine — Furniture, without the markup." },
      {
        property: "og:description",
        content:
          "Made in our workshop, delivered to your home. No showrooms, no distributors, no middle man.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SERVICES: [string, string][] = [
  ["Free delivery & assembly", "Across Bengaluru, scheduled at your time."],
  ["5-year frame warranty", "On every sofa, bed and recliner."],
  ["30-day returns", "If it doesn't suit your home, we pick it up."],
];

function Index() {
  const { getStoreProduct: getProduct } = useCatalogue();
  const bestsellers = BESTSELLER_SLUGS.map(getProduct).filter((p): p is Product => Boolean(p));

  return (
    <>
      <section className="container-page mt-8 max-md:mt-4">
        <HeroCarousel />
      </section>

      <section className="container-page mt-24 max-md:mt-14">
        <h2 className="text-h2">Shop by category</h2>
        {/* Phone: one swipeable row of 110px tiles. Tablet: 4 × 2. Desktop: 8 in a row. */}
        <div className="no-scrollbar mt-8 grid grid-cols-4 gap-4 max-md:-mx-4 max-md:mt-6 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-4 max-md:gap-3 max-md:overflow-x-auto max-md:px-4 xl:grid-cols-8">
          {TYPE_TILES.map((tile) => {
            const product = getProduct(tile.slug);
            if (!product) return null;
            return (
              <Link
                key={tile.label}
                to="/category/$category"
                params={{ category: tile.category }}
                search={tile.type ? { type: [tile.type] } : {}}
                className="group block max-md:w-[110px] max-md:shrink-0 max-md:snap-start"
              >
                <div className="aspect-square rounded-box border border-transparent bg-tile p-[12%] transition-colors duration-150 group-hover:border-pine">
                  <ProductPhoto product={product} finishId={product.finishes[0]?.id ?? ""} />
                </div>
                <div className="mt-3 text-center text-small">{tile.label}</div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="container-page mt-24 max-md:mt-14">
        <div className="flex items-baseline justify-between">
          <h2 className="text-h2">Bestsellers</h2>
          <Link
            to="/category/$category"
            params={{ category: "all" }}
            className="border-b border-ink text-small transition-colors duration-150 hover:border-pine hover:text-pine"
          >
            View all
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-8 max-md:mt-6 max-md:gap-x-3 max-md:gap-y-8 lg:grid-cols-4">
          {bestsellers.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      <section className="container-page mt-24 max-md:mt-14">
        <div className="grid grid-cols-1 border-y border-line md:grid-cols-3">
          {SERVICES.map(([title, line], i) => (
            <div
              key={title}
              className={`px-8 py-8 max-md:px-0 max-md:py-5 ${i > 0 ? "max-md:border-t md:border-l" : ""}`}
            >
              <div className="font-medium">{title}</div>
              <div className="mt-1 text-small text-muted">{line}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
