import { createFileRoute } from "@tanstack/react-router";

import { JournalCard } from "@/components/JournalCard";
import { JOURNAL_POSTS } from "@/data/journal";

const TITLE = "Journal — Pillow & Pine";
const DESCRIPTION = "Notes on how we make, price and deliver furniture.";

export const Route = createFileRoute("/journal/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JournalIndex,
});

function JournalIndex() {
  const [featured, ...rest] = JOURNAL_POSTS;

  return (
    <div className="container-page mt-12 max-md:mt-6">
      <h1 className="text-h1">Journal</h1>
      <p className="mt-4 text-muted">Notes on how we make, price and deliver furniture.</p>

      {featured ? (
        <div className="mt-12 max-md:mt-8">
          <JournalCard post={featured} featured />
        </div>
      ) : null}

      <div className="mt-24 grid grid-cols-1 gap-x-8 gap-y-16 max-md:mt-14 max-md:gap-y-12 md:grid-cols-2">
        {rest.map((post) => (
          <JournalCard key={post.slug} post={post} />
        ))}
      </div>
    </div>
  );
}
