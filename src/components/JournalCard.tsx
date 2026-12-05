import { Link } from "@tanstack/react-router";

import { coverPath, formatPostDate, type JournalPost } from "@/data/journal";

/** Cover photo in a tile box: contain, multiply blend, never cropped. */
export function JournalCover({
  post,
  ratio,
  priority = false,
}: {
  post: JournalPost;
  ratio: "16/10" | "16/9";
  priority?: boolean;
}) {
  return (
    <div
      className="isolate overflow-hidden rounded-box bg-tile p-[4%]"
      style={{ aspectRatio: ratio }}
    >
      <img
        src={coverPath(post)}
        alt=""
        width={1024}
        height={1024}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        className="size-full object-contain mix-blend-multiply"
      />
    </div>
  );
}

export function PostMeta({ post }: { post: JournalPost }) {
  return (
    <div className="text-[12px] text-muted">
      <time dateTime={post.date}>{formatPostDate(post.date)}</time>
      <span className="mx-2">·</span>
      {post.readTime}
    </div>
  );
}

/** A post on the Journal index: a wide row when featured, otherwise image above text. */
export function JournalCard({ post, featured = false }: { post: JournalPost; featured?: boolean }) {
  const params = { slug: post.slug };
  return (
    <article
      className={
        featured ? "grid grid-cols-1 items-center gap-8 lg:grid-cols-[60fr_40fr] lg:gap-12" : ""
      }
    >
      <Link to="/journal/$slug" params={params} tabIndex={-1} aria-hidden className="block">
        <JournalCover post={post} ratio="16/10" priority={featured} />
      </Link>
      <div className={featured ? "min-w-0" : "mt-6 max-md:mt-4"}>
        <div className="text-label text-muted">{post.category}</div>
        <h2 className="text-h2 mt-3">
          <Link
            to="/journal/$slug"
            params={params}
            className="transition-colors duration-150 hover:text-pine"
          >
            {post.title}
          </Link>
        </h2>
        <p className="mt-4 line-clamp-2 text-muted max-md:mt-3">{post.excerpt}</p>
        <Link
          to="/journal/$slug"
          params={params}
          aria-label={`Read: ${post.title}`}
          className="mt-6 inline-block border-b border-ink text-[16px] font-medium max-md:mt-4 transition-colors duration-150 hover:border-pine hover:text-pine"
        >
          Read →
        </Link>
        <div className="mt-4">
          <PostMeta post={post} />
        </div>
      </div>
    </article>
  );
}
