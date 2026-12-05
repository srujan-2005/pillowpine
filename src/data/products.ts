// All catalogue data. Prices in rupees.
// Photo path rule: /products/{slug}__{finishId}[__{choiceId} for each option group with its own photos].jpg

export type CategoryId = "sofas" | "beds" | "tables" | "chairs" | "recliners";
export type Material = "Linen" | "Velvet" | "Bouclé" | "Leatherette" | "Wood" | "Mesh";
export type ColourId =
  | "oat"
  | "pine"
  | "charcoal"
  | "oak"
  | "walnut"
  | "black"
  | "grey"
  | "white"
  | "tan"
  | "espresso";
/** URL parameter (and selection key) of every option group besides the finish. */
export const OPTION_PARAMS = [
  "legs",
  "side",
  "type",
  "storage",
  "size",
  "shape",
  "headrest",
  "ottoman",
  "seats",
  // Used by an option the admin adds whose name is not one of the above.
  "option",
] as const;
export type OptionParam = (typeof OPTION_PARAMS)[number];

/** Which line drawing the dimension panel uses. */
export type DiagramKind =
  | "sofa"
  | "l-shape"
  | "bed"
  | "desk"
  | "coffee"
  | "office-chair"
  | "lounge"
  | "recliner";

export interface Dims {
  /** Overall width, depth (or length) and height in cm. */
  w: number;
  d: number;
  h: number;
}

export interface TypeDef {
  id: string;
  name: string;
}

export interface Category {
  id: CategoryId;
  name: string;
  types: TypeDef[];
}

export const CATEGORIES: Category[] = [
  {
    id: "sofas",
    name: "Sofas",
    types: [
      { id: "3-seater", name: "3-Seater" },
      { id: "l-shape", name: "L-Shape" },
    ],
  },
  {
    id: "beds",
    name: "Beds",
    types: [
      { id: "queen", name: "Queen" },
      { id: "king", name: "King" },
    ],
  },
  {
    id: "tables",
    name: "Tables",
    types: [
      { id: "office-table", name: "Office Table" },
      { id: "coffee-table", name: "Coffee Table" },
    ],
  },
  {
    id: "chairs",
    name: "Chairs",
    types: [
      { id: "office-chair", name: "Office Chair" },
      { id: "lounge-chair", name: "Lounge Chair" },
    ],
  },
  {
    id: "recliners",
    name: "Recliners",
    types: [
      { id: "1-seater", name: "1-Seater" },
      { id: "2-seater", name: "2-Seater" },
    ],
  },
];

export const MATERIALS: Material[] = ["Linen", "Velvet", "Bouclé", "Leatherette", "Wood", "Mesh"];

export const COLOURS: { id: ColourId; name: string; hex: string }[] = [
  { id: "oat", name: "Oat", hex: "#CFC3AE" },
  { id: "pine", name: "Pine", hex: "#2F4A3A" },
  { id: "charcoal", name: "Charcoal", hex: "#4A4845" },
  { id: "oak", name: "Natural Oak", hex: "#C9A77C" },
  { id: "walnut", name: "Walnut", hex: "#5C3A24" },
  { id: "black", name: "Black", hex: "#1E1E1E" },
  { id: "grey", name: "Grey", hex: "#8C8A86" },
  { id: "white", name: "White", hex: "#EDEBE6" },
  { id: "tan", name: "Tan", hex: "#A86F44" },
  { id: "espresso", name: "Espresso", hex: "#3E2A20" },
];

export interface Finish {
  id: string;
  name: string;
  /** One hex, or two for a split swatch. */
  swatch: string[];
  delta: number;
  materials: Material[];
  colours: ColourId[];
}

export interface Choice {
  id: string;
  name: string;
  /** Dimensions text shown on the button. */
  detail?: string;
  delta: number;
  /** Overall dimensions this choice changes. */
  dims?: Partial<Dims>;
}

export interface OptionGroup {
  id: OptionParam;
  label: string;
  choices: Choice[];
  /** False when the choice has no photo of its own (the chaise side mirrors the photo). */
  inPhoto: boolean;
  /** Shown above the finish on the product page. */
  beforeFinish?: boolean;
}

export interface Product {
  slug: string;
  name: string;
  category: CategoryId;
  /** Catalogue type ids this product is listed under. */
  typeIds: string[];
  basePrice: number;
  shortDescription: string;
  materialsAndCare: string[];
  finishes: Finish[];
  /** Every option besides the finish, in photo-filename order. */
  options: OptionGroup[];
  /** The option group whose choice ids are the catalogue type ids (bed, recliner). */
  typeGroup?: OptionParam;
  /** Overall dimensions before any choice changes them. */
  dims: Dims;
  diagram: DiagramKind;
  /** Office chair seat-height range. */
  seat?: [number, number];
  /** Hidden products are not shown in the store. Missing means active. */
  status?: "active" | "hidden";
  /** File-name base of the photos when it differs from the slug (the slug was edited). */
  photoBase?: string;
}

const SOFA_FINISH_BASE = [
  { id: "oat-linen", name: "Oat Linen", swatch: ["#CFC3AE"], materials: ["Linen"], colours: ["oat"] },
  { id: "pine-velvet", name: "Pine Velvet", swatch: ["#2F4A3A"], materials: ["Velvet"], colours: ["pine"] },
  {
    id: "charcoal-boucle",
    name: "Charcoal Bouclé",
    swatch: ["#4A4845"],
    materials: ["Bouclé"],
    colours: ["charcoal"],
  },
] satisfies Omit<Finish, "delta">[];

function sofaFinishes(deltas: [number, number, number]): Finish[] {
  return SOFA_FINISH_BASE.map((f, i) => ({ ...f, delta: deltas[i] ?? 0 }));
}

function fabricWoodFinishes(deltas: [number, number, number]): Finish[] {
  const base = [
    {
      id: "oat-walnut",
      name: "Oat Linen · Walnut",
      swatch: ["#CFC3AE", "#5C3A24"],
      materials: ["Linen", "Wood"],
      colours: ["oat", "walnut"],
    },
    {
      id: "pine-walnut",
      name: "Pine Velvet · Walnut",
      swatch: ["#2F4A3A", "#5C3A24"],
      materials: ["Velvet", "Wood"],
      colours: ["pine", "walnut"],
    },
    {
      id: "charcoal-blackoak",
      name: "Charcoal Bouclé · Black Oak",
      swatch: ["#4A4845", "#222120"],
      materials: ["Bouclé", "Wood"],
      colours: ["charcoal", "black"],
    },
  ] satisfies Omit<Finish, "delta">[];
  return base.map((f, i) => ({ ...f, delta: deltas[i] ?? 0 }));
}

export const PRODUCTS: Product[] = [
  {
    slug: "sofa-3-seater",
    name: "Ridge Sofa",
    category: "sofas",
    typeIds: ["3-seater"],
    basePrice: 38900,
    shortDescription:
      "A three-seater sofa with a kiln-dried hardwood frame and foam seat cushions, on solid oak or black metal legs.",
    materialsAndCare: [
      "Oat Linen: linen-blend weave. Vacuum weekly and blot spills with a dry cloth.",
      "Pine Velvet: polyester velvet. Brush in the direction of the pile.",
      "Charcoal Bouclé: looped polyester bouclé. Vacuum with a soft brush attachment.",
      "Legs: solid oak with a clear matt lacquer, or powder-coated black steel. Wipe with a dry cloth.",
    ],
    finishes: sofaFinishes([0, 3000, 4000]),
    options: [
      {
        id: "legs",
        label: "Legs",
        inPhoto: true,
        choices: [
          { id: "oak-legs", name: "Solid Oak", delta: 0 },
          { id: "black-legs", name: "Black Metal", delta: 1500 },
        ],
      },
    ],
    dims: { w: 210, d: 90, h: 82 },
    diagram: "sofa",
  },
  {
    slug: "sofa-l-shape",
    name: "Ridge L-Shape Sofa",
    category: "sofas",
    typeIds: ["l-shape"],
    basePrice: 64900,
    shortDescription:
      "An L-shaped sofa with a chaise on the right or the left. Kiln-dried hardwood frame, foam seat cushions and solid oak legs.",
    materialsAndCare: [
      "Oat Linen: linen-blend weave. Vacuum weekly and blot spills with a dry cloth.",
      "Pine Velvet: polyester velvet. Brush in the direction of the pile.",
      "Charcoal Bouclé: looped polyester bouclé. Vacuum with a soft brush attachment.",
      "Legs: solid oak with a clear matt lacquer. Wipe with a dry cloth.",
    ],
    finishes: sofaFinishes([0, 4000, 5000]),
    options: [
      {
        id: "side",
        label: "Chaise side",
        inPhoto: false,
        choices: [
          { id: "right", name: "Right", delta: 0 },
          { id: "left", name: "Left", delta: 0 },
        ],
      },
    ],
    dims: { w: 270, d: 160, h: 82 },
    diagram: "l-shape",
  },
  {
    slug: "bed",
    name: "Cedar Bed",
    category: "beds",
    typeIds: ["queen", "king"],
    basePrice: 32900,
    shortDescription:
      "A platform bed with an upholstered headboard and a solid wood frame. Available in Queen and King, with optional hydraulic lift storage.",
    materialsAndCare: [
      "Oat Linen · Walnut: linen-blend headboard on a walnut frame.",
      "Pine Velvet · Walnut: polyester velvet headboard on a walnut frame.",
      "Charcoal Bouclé · Black Oak: polyester bouclé headboard on a black-stained oak frame.",
      "Vacuum the headboard with a soft brush. Wipe the frame with a dry cloth.",
    ],
    finishes: fabricWoodFinishes([0, 2000, 2500]),
    options: [
      {
        id: "type",
        label: "Type",
        inPhoto: true,
        beforeFinish: true,
        choices: [
          {
            id: "queen",
            name: "Queen",
            detail: "Mattress 152 × 198 · Overall W168 × L214 × H105",
            delta: 0,
            dims: { w: 168 },
          },
          {
            id: "king",
            name: "King",
            detail: "Mattress 182 × 198 · Overall W198 × L214 × H105",
            delta: 6000,
            dims: { w: 198 },
          },
        ],
      },
      {
        id: "storage",
        label: "Storage",
        inPhoto: true,
        choices: [
          { id: "no-storage", name: "No storage", delta: 0 },
          { id: "storage-open", name: "Hydraulic lift storage", delta: 7500 },
        ],
      },
    ],
    typeGroup: "type",
    dims: { w: 168, d: 214, h: 105 },
    diagram: "bed",
  },
  {
    slug: "table-office",
    name: "Atlas Office Table",
    category: "tables",
    typeIds: ["office-table"],
    basePrice: 18900,
    shortDescription:
      "A work desk with a wood top on a powder-coated steel frame, in two widths.",
    materialsAndCare: [
      "Natural Oak · White Steel: oak top with a clear matt lacquer on a white powder-coated steel frame.",
      "Walnut · Black Steel: walnut top on a black powder-coated steel frame.",
      "Ebonised Oak · Black Steel: black-stained oak top on a black powder-coated steel frame.",
      "Wipe with a damp cloth and dry straight away. Use coasters under hot cups.",
    ],
    finishes: [
      {
        id: "oak-white",
        name: "Natural Oak · White Steel",
        swatch: ["#C9A77C", "#EDEBE6"],
        delta: 0,
        materials: ["Wood"],
        colours: ["oak", "white"],
      },
      {
        id: "walnut-black",
        name: "Walnut · Black Steel",
        swatch: ["#5C3A24", "#1E1E1E"],
        delta: 1500,
        materials: ["Wood"],
        colours: ["walnut", "black"],
      },
      {
        id: "ebony-black",
        name: "Ebonised Oak · Black Steel",
        swatch: ["#222120", "#1E1E1E"],
        delta: 1500,
        materials: ["Wood"],
        colours: ["black"],
      },
    ],
    options: [
      {
        id: "size",
        label: "Size",
        inPhoto: true,
        choices: [
          { id: "w120", name: "120 cm", detail: "W120 × D70 × H75", delta: 0, dims: { w: 120 } },
          { id: "w160", name: "160 cm", detail: "W160 × D70 × H75", delta: 3500, dims: { w: 160 } },
        ],
      },
    ],
    dims: { w: 120, d: 70, h: 75 },
    diagram: "desk",
  },
  {
    slug: "table-coffee",
    name: "Loop Coffee Table",
    category: "tables",
    typeIds: ["coffee-table"],
    basePrice: 14900,
    shortDescription:
      "A low coffee table in solid wood on four round legs, with a rectangular or a round top.",
    materialsAndCare: [
      "Natural Oak: solid oak with a clear matt lacquer.",
      "Walnut: solid walnut with a clear matt lacquer.",
      "Ebonised Oak: solid oak with a black stain and matt lacquer.",
      "Wipe with a damp cloth and dry straight away. Use coasters under hot cups.",
    ],
    finishes: [
      {
        id: "natural-oak",
        name: "Natural Oak",
        swatch: ["#C9A77C"],
        delta: 0,
        materials: ["Wood"],
        colours: ["oak"],
      },
      {
        id: "walnut",
        name: "Walnut",
        swatch: ["#5C3A24"],
        delta: 1200,
        materials: ["Wood"],
        colours: ["walnut"],
      },
      {
        id: "ebonised",
        name: "Ebonised Oak",
        swatch: ["#222120"],
        delta: 1200,
        materials: ["Wood"],
        colours: ["black"],
      },
    ],
    options: [
      {
        id: "shape",
        label: "Shape",
        inPhoto: true,
        choices: [
          { id: "rectangle", name: "Rectangle 110 × 60", delta: 0, dims: { w: 110, d: 60 } },
          { id: "round", name: "Round Ø 90", delta: 1000, dims: { w: 90, d: 90 } },
        ],
      },
    ],
    dims: { w: 110, d: 60, h: 40 },
    diagram: "coffee",
  },
  {
    slug: "chair-office",
    name: "Form Office Chair",
    category: "chairs",
    typeIds: ["office-chair"],
    basePrice: 15900,
    shortDescription:
      "A mesh office chair with adjustable seat height on a five-star base with castors, with or without a headrest.",
    materialsAndCare: [
      "Black Mesh · Black Frame: polyester mesh on a black nylon and steel frame.",
      "Grey Mesh · White Frame: polyester mesh on a white nylon and steel frame.",
      "Pine Mesh · Black Frame: polyester mesh on a black nylon and steel frame.",
      "Vacuum the mesh. Wipe the frame with a damp cloth.",
    ],
    finishes: [
      {
        id: "black-black",
        name: "Black Mesh · Black Frame",
        swatch: ["#1E1E1E", "#1E1E1E"],
        delta: 0,
        materials: ["Mesh"],
        colours: ["black"],
      },
      {
        id: "grey-white",
        name: "Grey Mesh · White Frame",
        swatch: ["#8C8A86", "#EDEBE6"],
        delta: 800,
        materials: ["Mesh"],
        colours: ["grey", "white"],
      },
      {
        id: "pine-black",
        name: "Pine Mesh · Black Frame",
        swatch: ["#2F4A3A", "#1E1E1E"],
        delta: 800,
        materials: ["Mesh"],
        colours: ["pine", "black"],
      },
    ],
    options: [
      {
        id: "headrest",
        label: "Headrest",
        inPhoto: true,
        choices: [
          { id: "no-headrest", name: "No headrest", delta: 0 },
          { id: "headrest", name: "With headrest", delta: 1500, dims: { h: 122 } },
        ],
      },
    ],
    dims: { w: 66, d: 64, h: 102 },
    diagram: "office-chair",
    seat: [44, 52],
  },
  {
    slug: "chair-lounge",
    name: "Nook Lounge Chair",
    category: "chairs",
    typeIds: ["lounge-chair"],
    basePrice: 19900,
    shortDescription:
      "A lounge chair with upholstered seat and back cushions on a solid wood frame, with an optional matching ottoman.",
    materialsAndCare: [
      "Oat Linen · Walnut: linen-blend cushions on a walnut frame.",
      "Pine Velvet · Walnut: polyester velvet cushions on a walnut frame.",
      "Charcoal Bouclé · Black Oak: polyester bouclé cushions on a black-stained oak frame.",
      "Vacuum the cushions with a soft brush. Wipe the frame with a dry cloth.",
    ],
    finishes: fabricWoodFinishes([0, 1500, 2000]),
    options: [
      {
        id: "ottoman",
        label: "Ottoman",
        inPhoto: true,
        choices: [
          { id: "no-ottoman", name: "No ottoman", delta: 0 },
          { id: "ottoman", name: "With matching ottoman", detail: "W55 × D45 × H42", delta: 6500 },
        ],
      },
    ],
    dims: { w: 72, d: 80, h: 78 },
    diagram: "lounge",
  },
  {
    slug: "recliner",
    name: "Rest Recliner",
    category: "recliners",
    typeIds: ["1-seater", "2-seater"],
    basePrice: 34900,
    shortDescription:
      "A recliner in leatherette on a steel reclining mechanism, as a single seat or a two-seater.",
    materialsAndCare: [
      "Tan, Espresso and Charcoal: polyurethane leatherette over foam.",
      "Frame: hardwood with a steel reclining mechanism.",
      "Wipe with a soft damp cloth. Keep out of direct sunlight.",
    ],
    finishes: [
      {
        id: "tan",
        name: "Tan Leatherette",
        swatch: ["#A86F44"],
        delta: 0,
        materials: ["Leatherette"],
        colours: ["tan"],
      },
      {
        id: "espresso",
        name: "Espresso Leatherette",
        swatch: ["#3E2A20"],
        delta: 0,
        materials: ["Leatherette"],
        colours: ["espresso"],
      },
      {
        id: "charcoal",
        name: "Charcoal Leatherette",
        swatch: ["#3F3E3C"],
        delta: 0,
        materials: ["Leatherette"],
        colours: ["charcoal"],
      },
    ],
    options: [
      {
        id: "seats",
        label: "Seats",
        inPhoto: true,
        choices: [
          { id: "1-seater", name: "1-Seater", detail: "W88 × D95 × H102", delta: 0, dims: { w: 88 } },
          { id: "2-seater", name: "2-Seater", detail: "W150 × D95 × H102", delta: 28000, dims: { w: 150 } },
        ],
      },
    ],
    typeGroup: "seats",
    dims: { w: 88, d: 95, h: 102 },
    diagram: "recliner",
  },
];

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getCategory(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

/** Photo of one combination: the finish plus every option group that has its own photos. */
export function photoPath(p: Product, finishId: string, choices: Record<string, string> = {}): string {
  const parts = p.options
    .filter((g) => g.inPhoto)
    .map((g) => g.choices.find((c) => c.id === choices[g.id])?.id ?? g.choices[0]?.id ?? "");
  return `/products/${[p.photoBase ?? p.slug, finishId, ...parts].join("__")}.jpg`;
}

/** One labelled photo slot per finish × photo option combination, e.g. "Oat Linen · Solid Oak". */
export function photoSlots(p: Product): { path: string; label: string }[] {
  let combos: { choices: Record<string, string>; names: string[] }[] = [{ choices: {}, names: [] }];
  for (const g of p.options.filter((o) => o.inPhoto)) {
    combos = combos.flatMap((c) =>
      g.choices.map((ch) => ({
        choices: { ...c.choices, [g.id]: ch.id },
        names: [...c.names, ch.name],
      })),
    );
  }
  return p.finishes.flatMap((f) =>
    combos.map((c) => ({
      path: photoPath(p, f.id, c.choices),
      label: [f.name, ...c.names].join(" · "),
    })),
  );
}

/** Every photo a product has, one per finish × photo option combination. */
export function allPhotoPaths(p: Product): string[] {
  let combos: Record<string, string>[] = [{}];
  for (const g of p.options.filter((o) => o.inPhoto)) {
    combos = combos.flatMap((c) => g.choices.map((ch) => ({ ...c, [g.id]: ch.id })));
  }
  return p.finishes.flatMap((f) => combos.map((c) => photoPath(p, f.id, c)));
}

/** "Sofas · 3-Seater"; products spanning two types list both. */
export function cardTypeLabel(p: Product, categories: Category[] = CATEGORIES): string {
  const category = categories.find((c) => c.id === p.category);
  const names = p.typeIds
    .map((id) => category?.types.find((t) => t.id === id)?.name)
    .filter((n): n is string => Boolean(n));
  return names.length > 0 ? `${category?.name ?? ""} · ${names.join(" / ")}` : (category?.name ?? "");
}

export const BESTSELLER_SLUGS = ["sofa-3-seater", "bed", "chair-office", "recliner"];

/** Home page "Shop by category" tiles. */
export const TYPE_TILES: { label: string; slug: string; category: CategoryId; type?: string }[] = [
  { label: "3-Seater Sofas", slug: "sofa-3-seater", category: "sofas", type: "3-seater" },
  { label: "L-Shape Sofas", slug: "sofa-l-shape", category: "sofas", type: "l-shape" },
  { label: "Beds", slug: "bed", category: "beds" },
  { label: "Office Tables", slug: "table-office", category: "tables", type: "office-table" },
  { label: "Coffee Tables", slug: "table-coffee", category: "tables", type: "coffee-table" },
  { label: "Office Chairs", slug: "chair-office", category: "chairs", type: "office-chair" },
  { label: "Lounge Chairs", slug: "chair-lounge", category: "chairs", type: "lounge-chair" },
  { label: "Recliners", slug: "recliner", category: "recliners" },
];
