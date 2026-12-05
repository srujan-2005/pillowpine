import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";

import { JournalCard, JournalCover, PostMeta } from "@/components/JournalCard";
import { ProductCard } from "@/components/ProductCard";
import { TableScroll } from "@/components/TableScroll";
import { getPost, JOURNAL_POSTS, type JournalBlock } from "@/data/journal";
import type { Product } from "@/data/products";
import { useCatalogue } from "@/lib/catalogue";

export const Route = createFileRoute("/journal/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return { title: post.title, excerpt: post.excerpt };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} — Pillow & Pine Journal` : "Pillow & Pine";
    const description =
      loaderData?.excerpt ?? "Notes on how we make, price and deliver furniture.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: PostPage,
  notFoundComponent: PostNotFound,
  errorComponent: PostError,
});

const TEXT_LINK =
  "border-b border-ink text-small transition-colors duration-150 hover:border-pine hover:text-pine";

function PostNotFound() {
  return (
    <div className="container-page mt-24">
      <h1 className="text-h2">Post not found</h1>
      <Link to="/journal" className={`mt-6 inline-block ${TEXT_LINK}`}>
        Journal
      </Link>
    </div>
  );
}

function PostError({ error }: ErrorComponentProps) {
  return (
    <div className="container-page mt-24">
      <h1 className="text-h2">This post could not be shown</h1>
      <p className="mt-4 text-muted">{error instanceof Error ? error.message : ""}</p>
      <Link to="/journal" className={`mt-6 inline-block ${TEXT_LINK}`}>
        Journal
      </Link>
    </div>
  );
}

function Block({ block }: { block: JournalBlock }) {
  if (block.kind === "p") return <p className="mt-5 first:mt-0">{block.text}</p>;

  const align = (i: number) => (block.figures && i > 0 ? "text-right" : "");
  return (
    <div className="mt-6 text-[16px] leading-normal first:mt-0">
      <TableScroll minWidth={block.head.length > 2 ? 560 : 320}>
      <table className="w-full border-collapse text-left">
        {block.caption ? (
          <caption className="text-label pb-4 text-left text-muted">{block.caption}</caption>
        ) : null}
        <thead>
          <tr className="border-b border-line">
            {block.head.map((h, i) => (
              <th key={i} className={`text-label py-3 pr-4 last:pr-0 ${align(i)}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row) => (
            <tr key={row[0]} className="border-b border-line">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="py-3 pr-4 font-normal">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className={`py-3 pr-4 last:pr-0 ${align(i)}`}>
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
          {block.total ? (
            <tr className="border-t border-ink font-medium">
              {block.total.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="py-3 pr-4 font-medium">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className={`py-3 pr-4 last:pr-0 ${align(i)}`}>
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ) : null}
        </tbody>
      </table>
      </TableScroll>
      {block.note ? <p className="mt-4 text-[12px] text-muted">{block.note}</p> : null}
    </div>
  );
}

function PostPage() {
  const { slug } = Route.useParams();
  const post = getPost(slug);
  const { getStoreProduct: getProduct } = useCatalogue();
  if (!post) return <PostNotFound />;

  const products = post.productSlugs.map(getProduct).filter((p): p is Product => Boolean(p));
  const others = JOURNAL_POSTS.filter((p) => p.slug !== post.slug);

  return (
    <article className="mt-8 max-md:mt-5">
      <header className="container-page">
        <div className="mx-auto max-w-[680px]">
          <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
            <Link to="/journal" className="transition-colors duration-150 hover:text-pine">
              Journal
            </Link>
            <span className="mx-2">/</span>
            <span>{post.title}</span>
          </nav>
          <div className="text-label mt-8 text-muted max-md:mt-5">{post.category}</div>
          <h1 className="mt-3 font-serif text-[48px] leading-[1.1] tracking-[-0.01em] max-md:text-[32px]">
            {post.title}
          </h1>
          <div className="mt-4">
            <PostMeta post={post} />
          </div>
        </div>
      </header>

      <div className="container-page mt-12 max-md:mt-6">
        <div className="mx-auto max-w-[1040px]">
          <JournalCover post={post} ratio="16/9" priority />
        </div>
      </div>

      <div className="container-page mt-12 max-md:mt-8">
        <div className="mx-auto max-w-[680px] text-[18px] leading-[1.7] max-md:text-[17px]">
          {post.sections.map((section, i) => (
            <section key={i} className={i > 0 ? "mt-12 max-md:mt-10" : ""}>
              {section.heading ? (
                <h2 className="mb-4 font-serif text-[28px] leading-[1.2] tracking-[-0.01em] max-md:text-[24px]">
                  {section.heading}
                </h2>
              ) : null}
              {section.blocks.map((block, j) => (
                <Block key={j} block={block} />
              ))}
            </section>
          ))}
        </div>
      </div>

      <section className="container-page mt-24 max-md:mt-14">
        <h2 className="text-h2">Shop the products in this post</h2>
        <div className="mt-8 grid grid-cols-2 gap-8 max-md:mt-6 max-md:gap-x-3 max-md:gap-y-8 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      <section className="container-page mt-24 max-md:mt-14">
        <h2 className="text-h2">More from the Journal</h2>
        <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-16 max-md:mt-6 max-md:gap-y-12 md:grid-cols-2">
          {others.map((p) => (
            <JournalCard key={p.slug} post={p} />
          ))}
        </div>
      </section>
    </article>
  );
}
