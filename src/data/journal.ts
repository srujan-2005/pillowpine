// Journal posts. A small fixed set, kept in code beside the catalogue.

export type JournalBlock =
  | { kind: "p"; text: string }
  | {
      kind: "table";
      caption?: string;
      head: string[];
      rows: string[][];
      /** Emphasised last row. */
      total?: string[];
      /** Small muted note under the table. */
      note?: string;
      /** Right-align every column after the first (figures). */
      figures?: boolean;
    };

export interface JournalSection {
  /** H2 subheading; the intro section has none. */
  heading?: string;
  blocks: JournalBlock[];
}

export interface JournalPost {
  slug: string;
  title: string;
  category: string;
  /** ISO date, shown as "1 Dec 2026". */
  date: string;
  readTime: string;
  excerpt: string;
  /** Product photo file name in /public/products. */
  cover: string;
  sections: JournalSection[];
  /** Product slugs for "Shop the products in this post". */
  productSlugs: string[];
}

/** Newest first; the first post is the featured one. */
export const JOURNAL_POSTS: JournalPost[] = [
  {
    slug: "where-your-money-goes",
    title: "Where your money goes",
    category: "Pricing",
    date: "2026-12-01",
    readTime: "4 min read",
    excerpt:
      "Most furniture passes through a distributor and a showroom before it reaches you. Each adds its margin. We sell directly.",
    cover: "sofa-3-seater__oat-linen__oak-legs.jpg",
    sections: [
      {
        blocks: [
          {
            kind: "p",
            text: "Most furniture passes through a distributor and a showroom before it reaches you. Each adds its margin. We sell directly, so you pay for the sofa, not the chain.",
          },
        ],
      },
      {
        heading: "The Ridge Sofa, line by line",
        blocks: [
          {
            kind: "table",
            caption: "Ridge Sofa",
            head: ["", "Typical retail", "Pillow & Pine"],
            rows: [
              ["Materials", "₹16,500", "₹16,500"],
              ["Making", "₹9,800", "₹9,800"],
              ["Delivery & assembly", "₹2,600", "₹2,600"],
              ["Our margin", "₹10,000", "₹10,000"],
              ["Distributor margin", "₹9,500", "—"],
              ["Showroom margin", "₹14,600", "—"],
            ],
            total: ["Total", "₹63,000", "₹38,900"],
            note: "Demo figures for this prototype.",
            figures: true,
          },
        ],
      },
      {
        heading: "What we don't pay for",
        blocks: [
          {
            kind: "p",
            text: "We do not rent showrooms in malls. We do not keep stock in distributor warehouses, and nobody earns a sales commission on your order. In the table, those costs sit inside the distributor and showroom margins: ₹24,100 on a Ridge Sofa.",
          },
        ],
      },
      {
        heading: "What we don't cut",
        blocks: [
          {
            kind: "p",
            text: "Selling directly does not change what goes into the furniture. Frames are solid wood and cushions are high-density foam. Delivery and assembly are free, and the frame has a 5-year warranty.",
          },
        ],
      },
    ],
    productSlugs: ["sofa-3-seater", "sofa-l-shape"],
  },
  {
    slug: "choosing-sofa-fabric",
    title: "Linen, velvet or bouclé: picking a sofa fabric",
    category: "Materials",
    date: "2026-11-24",
    readTime: "5 min read",
    excerpt:
      "Three fabrics, three ways of wearing in. What each one looks like after a year of use, and which home it suits.",
    cover: "sofa-3-seater__pine-velvet__oak-legs.jpg",
    sections: [
      {
        heading: "Linen",
        blocks: [
          {
            kind: "p",
            text: "Linen breathes. Air moves through the weave, so the seat stays cool in warm, humid months. That makes it a good fit for Bengaluru weather.",
          },
          {
            kind: "p",
            text: "It has a relaxed, matte look, and it creases where you sit. The creases are part of the fabric. If you want a sofa that always looks pressed, linen is the wrong choice.",
          },
        ],
      },
      {
        heading: "Velvet",
        blocks: [
          {
            kind: "p",
            text: "Velvet takes colour well, so it looks rich and even across the whole sofa. The short pile is soft to sit on.",
          },
          {
            kind: "p",
            text: "The same pile shows marks. Pet hair, paw prints and the path of a hand across the seat stay visible until you brush the pile back.",
          },
        ],
      },
      {
        heading: "Bouclé",
        blocks: [
          {
            kind: "p",
            text: "Bouclé is woven from looped yarn, which gives it a textured surface. The texture hides everyday wear: small stains, creases and flattened spots are hard to see.",
          },
          {
            kind: "p",
            text: "The loops can snag. Claws, jewellery and Velcro can pull a loop out of the weave.",
          },
        ],
      },
      {
        heading: "Quick guide",
        blocks: [
          {
            kind: "table",
            head: ["Fabric", "Best for", "Watch out for"],
            rows: [
              ["Linen", "Warm rooms and a relaxed look", "Creases"],
              ["Velvet", "Rich colour and a soft seat", "Marks from pets"],
              ["Bouclé", "Hiding everyday wear", "Snagged loops"],
            ],
          },
        ],
      },
    ],
    productSlugs: ["sofa-3-seater", "chair-lounge"],
  },
  {
    slug: "queen-or-king",
    title: "Queen or King: measure before you choose",
    category: "Bedroom",
    date: "2026-11-18",
    readTime: "4 min read",
    excerpt:
      "A King is 30 cm wider than a Queen. Work out the room on paper, with walking space on three sides, before you pick one.",
    cover: "bed__oat-walnut__king__no-storage.jpg",
    sections: [
      {
        heading: "The sizes",
        blocks: [
          {
            kind: "p",
            text: "The Cedar Bed in Queen is W168 × L214 cm overall. In King it is W198 × L214 cm. Both are the same length; the King is 30 cm wider.",
          },
          {
            kind: "p",
            text: "Measure with the overall size, not the mattress size. The frame is wider and longer than the mattress it holds.",
          },
        ],
      },
      {
        heading: "Leave walking space",
        blocks: [
          {
            kind: "p",
            text: "Leave 60 cm clear on both sides of the bed and at the foot. That is enough to walk past and to make the bed.",
          },
        ],
      },
      {
        heading: "Minimum room size",
        blocks: [
          {
            kind: "p",
            text: "Add the walking space to the overall size of the bed, with the headboard against a wall.",
          },
          {
            kind: "table",
            head: ["Bed", "Minimum room"],
            rows: [
              ["Queen", "288 × 274 cm"],
              ["King", "318 × 274 cm"],
            ],
          },
          {
            kind: "p",
            text: "Wardrobes, desks and doors that open into the room need space on top of this.",
          },
        ],
      },
      {
        heading: "When storage helps",
        blocks: [
          {
            kind: "p",
            text: "Hydraulic lift storage holds about 1,200 L under the mattress. The platform lifts up, so it needs no extra floor space at the sides.",
          },
          {
            kind: "p",
            text: "It is most useful in smaller flats, for bedding, luggage and clothes that would otherwise need a cupboard.",
          },
        ],
      },
    ],
    productSlugs: ["bed"],
  },
];

export function getPost(slug: string): JournalPost | undefined {
  return JOURNAL_POSTS.find((p) => p.slug === slug);
}

export function coverPath(post: JournalPost): string {
  return `/products/${post.cover}`;
}

const POST_DATE = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-01" → "1 Dec 2026". The date is built from its numbers, never parsed from text. */
export function formatPostDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  return POST_DATE.format(new Date(Date.UTC(y, m - 1, d)));
}
