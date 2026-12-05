/** Head tags for pages that only make sense in this browser (account, admin): titled, not indexed. */
export function privateHead(title: string, description: string) {
  const full = `${title} — Pillow & Pine`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  };
}
