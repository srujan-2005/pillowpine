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
      <section className="container-page mt-8">
        <HeroCarousel />
      </section>

      <section className="container-page mt-24">
        <h2 className="text-h2">Shop by category</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {TYPE_TILES.map((tile) => {
            const product = getProduct(tile.slug);
            if (!product) return null;
            return (
              <Link
                key={tile.label}
                to="/category/$category"
                params={{ category: tile.category }}
                search={tile.type ? { type: [tile.type] } : {}}
                className="group block"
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

      <section className="container-page mt-24">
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
        <div className="mt-8 grid grid-cols-2 gap-8 lg:grid-cols-4">
          {bestsellers.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      <section className="container-page mt-24">
        <div className="grid grid-cols-1 border-y border-line sm:grid-cols-3">
          {SERVICES.map(([title, line], i) => (
            <div key={title} className={`px-8 py-8 ${i > 0 ? "sm:border-l sm:border-line" : ""}`}>
              <div className="font-medium">{title}</div>
              <div className="mt-1 text-small text-muted">{line}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
