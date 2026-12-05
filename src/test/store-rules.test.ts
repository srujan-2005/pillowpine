import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { JOURNAL_POSTS, coverPath, formatPostDate } from "@/data/journal";
import { fromPrice, hasOffer, isChoiceFree, summariseOffers } from "@/data/offers";
import { allPhotoPaths, CATEGORIES, getProduct, photoSlots, PRODUCTS, type Product } from "@/data/products";
import { checkCredentials, homeFor } from "@/lib/auth";
import { mergeCatalogue, missingPhotos, NO_OVERRIDES, withoutProduct, withProduct } from "@/lib/catalogue";
import { addAddress, defaultAddress, removeAddress, SEED_CUSTOMER, setDefaultAddress } from "@/lib/customer";
import { buildOrder, filterOrders, itemCount, nextStatuses, ordersOf, resolveLines, shippingFor, timelineIndex } from "@/lib/orders";
import { emptyDraft, fromDraft, toDraft, validateDraft } from "@/lib/productForm";
import { addLine } from "@/lib/cart";
import {
  defaultSelection,
  deliveryMessage,
  deriveConfig,
  priceBreakdown,
  selectionFromSearch,
  selectionToSearch,
  type ConfigSearch,
} from "@/lib/config";
import { formatINR } from "@/lib/format";

function product(slug: string): Product {
  const p = getProduct(slug);
  if (!p) throw new Error(`missing ${slug}`);
  return p;
}

function config(slug: string, search: ConfigSearch = {}) {
  const p = product(slug);
  return deriveConfig(p, selectionFromSearch(p, search));
}

describe("configured price", () => {
  it("Ridge Sofa defaults to ₹38,900 before offers", () => {
    expect(config("sofa-3-seater").listPrice).toBe(38900);
  });

  it("Ridge Sofa in Pine Velvet with Black Metal legs is base + 3,000 + 1,500", () => {
    expect(config("sofa-3-seater", { finish: "pine-velvet", legs: "black-legs" }).listPrice).toBe(
      38900 + 3000 + 1500,
    );
  });

  it("Ridge L-Shape in Charcoal Bouclé is ₹69,900 on either chaise side", () => {
    expect(config("sofa-l-shape", { finish: "charcoal-boucle", side: "left" }).listPrice).toBe(69900);
    expect(config("sofa-l-shape", { finish: "charcoal-boucle", side: "right" }).listPrice).toBe(69900);
  });

  it("Cedar Bed King, Charcoal, with storage is base + 6,000 + 2,500 + 7,500", () => {
    expect(
      config("bed", { type: "king", finish: "charcoal-blackoak", storage: "storage-open" }).listPrice,
    ).toBe(32900 + 6000 + 2500 + 7500);
  });

  it("Atlas Office Table 160 cm in Walnut is base + 1,500 + 3,500", () => {
    expect(config("table-office", { finish: "walnut-black", size: "w160" }).unitPrice).toBe(
      18900 + 1500 + 3500,
    );
  });

  it("Loop Coffee Table round in Ebonised is base + 1,200 + 1,000", () => {
    expect(config("table-coffee", { finish: "ebonised", shape: "round" }).unitPrice).toBe(
      14900 + 1200 + 1000,
    );
  });

  it("Form Office Chair in Grey with headrest is base + 800 + 1,500", () => {
    expect(config("chair-office", { finish: "grey-white", headrest: "headrest" }).unitPrice).toBe(
      15900 + 800 + 1500,
    );
  });

  it("Nook Lounge Chair in Charcoal with ottoman is base + 2,000 + 6,500", () => {
    expect(config("chair-lounge", { finish: "charcoal-blackoak", ottoman: "ottoman" }).unitPrice).toBe(
      19900 + 2000 + 6500,
    );
  });

  it("Rest Recliner 2-seater is base + 28,000 in every finish", () => {
    for (const finish of ["tan", "espresso", "charcoal"]) {
      expect(config("recliner", { finish, seats: "2-seater" }).unitPrice).toBe(34900 + 28000);
    }
  });

  it("formats rupees in the Indian style", () => {
    expect(formatINR(138900)).toBe("₹1,38,900");
  });
});

describe("Christmas offers", () => {
  it("every Ridge Sofa and Ridge L-Shape is ₹5,000 off per unit, in any finish", () => {
    expect(config("sofa-3-seater").unitPrice).toBe(38900 - 5000);
    expect(config("sofa-3-seater", { finish: "pine-velvet", legs: "black-legs" }).unitPrice).toBe(
      38900 + 3000 + 1500 - 5000,
    );
    expect(config("sofa-l-shape", { finish: "charcoal-boucle" }).unitPrice).toBe(69900 - 5000);
    expect(config("sofa-l-shape").offers).toEqual([
      { id: "christmas-sofa", label: "Christmas sofa offer", amount: 5000 },
    ]);
  });

  it("hydraulic storage costs ₹0 on a King bed", () => {
    const king = config("bed", { type: "king", storage: "storage-open" });
    expect(king.listPrice).toBe(32900 + 6000 + 7500);
    expect(king.unitPrice).toBe(32900 + 6000);
    expect(isChoiceFree(king.product, king.selection.choices, "storage", "storage-open")).toBe(true);
  });

  it("a Queen bed still pays ₹7,500 for storage, and a King without storage gets nothing off", () => {
    const queen = config("bed", { type: "queen", storage: "storage-open" });
    expect(queen.unitPrice).toBe(32900 + 7500);
    expect(isChoiceFree(queen.product, queen.selection.choices, "storage", "storage-open")).toBe(false);
    const king = config("bed", { type: "king" });
    expect(king.unitPrice).toBe(32900 + 6000);
    expect(king.offers).toEqual([]);
  });

  it("products outside the offers keep their price", () => {
    for (const slug of ["table-office", "table-coffee", "chair-office", "chair-lounge", "recliner"]) {
      const c = config(slug);
      expect(c.unitPrice).toBe(c.listPrice);
      expect(hasOffer(c.product)).toBe(false);
    }
  });

  it("cards show the From price after the discount", () => {
    expect(fromPrice(product("sofa-3-seater"))).toBe(33900);
    expect(fromPrice(product("sofa-l-shape"))).toBe(59900);
    expect(fromPrice(product("bed"))).toBe(32900);
    expect(fromPrice(product("recliner"))).toBe(34900);
  });

  it("an order lists each offer once, multiplied by quantity", () => {
    const sofa = config("sofa-3-seater");
    const lShape = config("sofa-l-shape");
    const bed = config("bed", { type: "king", storage: "storage-open" });
    const chair = config("chair-office");
    expect(
      summariseOffers([
        { offers: sofa.offers, qty: 2 },
        { offers: lShape.offers, qty: 1 },
        { offers: bed.offers, qty: 1 },
        { offers: chair.offers, qty: 3 },
      ]),
    ).toEqual([
      { id: "christmas-sofa", label: "Christmas sofa offer", amount: 15000 },
      { id: "king-storage", label: "King bed storage offer", amount: 7500 },
    ]);
  });
});

describe("photo of the chosen combination", () => {
  it("every option is part of the photo filename", () => {
    expect(config("sofa-3-seater", { finish: "pine-velvet", legs: "black-legs" }).imagePath).toBe(
      "/products/sofa-3-seater__pine-velvet__black-legs.jpg",
    );
    expect(config("table-office").imagePath).toBe("/products/table-office__oak-white__w120.jpg");
    expect(config("recliner", { finish: "espresso", seats: "2-seater" }).imagePath).toBe(
      "/products/recliner__espresso__2-seater.jpg",
    );
  });

  it("the bed photo is finish, then type, then storage", () => {
    expect(
      config("bed", { type: "king", finish: "pine-walnut", storage: "storage-open" }).imagePath,
    ).toBe("/products/bed__pine-walnut__king__storage-open.jpg");
  });

  it("the L-shape has one photo per finish; left chaise mirrors it, right does not", () => {
    const left = config("sofa-l-shape", { side: "left" });
    const right = config("sofa-l-shape", { side: "right" });
    expect(left.imagePath).toBe("/products/sofa-l-shape__oat-linen.jpg");
    expect(right.imagePath).toBe(left.imagePath);
    expect(left.mirror).toBe(true);
    expect(right.mirror).toBe(false);
  });

  it("there are 51 photos and each one exists", () => {
    const paths = PRODUCTS.flatMap(allPhotoPaths);
    expect(paths).toHaveLength(51);
    expect(paths.filter((p) => !existsSync(`public${p}`))).toEqual([]);
  });
});

describe("dimensions and labels follow the selection", () => {
  it("King bed is W198, Queen is W168", () => {
    expect(config("bed", { type: "king" }).dims.w).toBe(198);
    expect(config("bed").dims.w).toBe(168);
  });

  it("round coffee table is 90 × 90, rectangle is 110 × 60", () => {
    expect(config("table-coffee", { shape: "round" }).dims).toMatchObject({ w: 90, d: 90 });
    expect(config("table-coffee").dims).toMatchObject({ w: 110, d: 60 });
  });

  it("office table is 120 or 160 cm wide", () => {
    expect(config("table-office").dims.w).toBe(120);
    expect(config("table-office", { size: "w160" }).dims.w).toBe(160);
  });

  it("recliner types are 1-Seater and 2-Seater", () => {
    expect(CATEGORIES.find((c) => c.id === "recliners")?.types.map((t) => t.name)).toEqual([
      "1-Seater",
      "2-Seater",
    ]);
    expect(config("recliner", { seats: "2-seater" }).typeLabel).toBe("Recliners · 2-Seater");
  });

  it("a configuration survives the round trip through the page address", () => {
    const p = product("bed");
    const sel = selectionFromSearch(p, { type: "king", finish: "pine-walnut", storage: "storage-open" });
    expect(selectionFromSearch(p, selectionToSearch(p, sel))).toEqual(sel);
  });

  it("an unknown option value falls back to the default", () => {
    expect(config("sofa-3-seater", { legs: "gold" }).selection.choices["legs"]).toBe("oak-legs");
  });
});

describe("price breakdown", () => {
  it("splits 42 / 25 / 7 / 26 and adds back up to the total", () => {
    const b = priceBreakdown(41900);
    expect(b.materials).toBe(17598);
    expect(b.making).toBe(10475);
    expect(b.delivery).toBe(2933);
    expect(b.materials + b.making + b.delivery + b.margin).toBe(41900);
  });
});

describe("pincode check", () => {
  it("560 pincodes get a date 10 days out", () => {
    expect(deliveryMessage("560001", new Date(2026, 11, 5))).toBe("Delivery by 15 Dec");
  });

  it("other pincodes are outside the delivery area", () => {
    expect(deliveryMessage("110001", new Date(2026, 11, 5))).toBe(
      "We currently deliver only in Bengaluru.",
    );
  });
});

describe("cart lines", () => {
  it("same configuration adds to the quantity; a different option is a separate line", () => {
    const p = product("sofa-3-seater");
    const a = defaultSelection(p);
    const b = selectionFromSearch(p, { legs: "black-legs" });
    let lines = addLine([], p.slug, a, 1);
    lines = addLine(lines, p.slug, a, 2);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.qty).toBe(3);
    lines = addLine(lines, p.slug, b, 1);
    expect(lines).toHaveLength(2);
  });
});

describe("journal posts", () => {
  it("every cover photo exists and every related product is in the catalogue", () => {
    expect(JOURNAL_POSTS.map((p) => p.slug)).toEqual([
      "where-your-money-goes",
      "choosing-sofa-fabric",
      "queen-or-king",
    ]);
    for (const post of JOURNAL_POSTS) {
      expect(existsSync(`public${coverPath(post)}`)).toBe(true);
      expect(post.productSlugs.filter((s) => !getProduct(s))).toEqual([]);
    }
  });

  it("dates read as day, short month, year", () => {
    expect(formatPostDate("2026-12-01")).toBe("1 Dec 2026");
    expect(formatPostDate("2026-11-24")).toBe("24 Nov 2026");
  });
});

describe("demo sign-in", () => {
  it("the customer login opens the account and the admin login opens the admin portal", () => {
    const customer = checkCredentials("customer@pillowandpine.demo", "Customer123");
    const admin = checkCredentials("admin@pillowandpine.demo", "Admin123");
    expect(customer?.role).toBe("customer");
    expect(admin?.role).toBe("admin");
    expect(homeFor("customer")).toBe("/account");
    expect(homeFor("admin")).toBe("/admin");
  });

  it("a wrong password, a wrong email or the other account's password is refused", () => {
    expect(checkCredentials("customer@pillowandpine.demo", "customer123")).toBeNull();
    expect(checkCredentials("someone@pillowandpine.demo", "Customer123")).toBeNull();
    expect(checkCredentials("admin@pillowandpine.demo", "Customer123")).toBeNull();
  });
});

describe("customer addresses", () => {
  it("the demo customer is Arjun Rao with one default address in Indiranagar 560038", () => {
    expect(SEED_CUSTOMER.name).toBe("Arjun Rao");
    expect(SEED_CUSTOMER.addresses).toHaveLength(1);
    expect(defaultAddress(SEED_CUSTOMER)).toMatchObject({ area: "Indiranagar", pincode: "560038" });
  });

  it("only one address is the default, and removing it passes the default on", () => {
    const fields = { name: "Arjun Rao", phone: "9845012345", line: "5, 1st Cross", area: "Koramangala", city: "Bengaluru", pincode: "560034" };
    let c = addAddress(SEED_CUSTOMER, "addr-2", fields);
    expect(c.defaultAddressId).toBe("addr-1");
    c = setDefaultAddress(c, "addr-2");
    expect(defaultAddress(c)?.area).toBe("Koramangala");
    c = removeAddress(c, "addr-2");
    expect(c.defaultAddressId).toBe("addr-1");
    c = removeAddress(c, "addr-1");
    expect(c.defaultAddressId).toBeNull();
  });
});

describe("placed orders", () => {
  const catalogue = mergeCatalogue(NO_OVERRIDES);
  const sofa = product("sofa-l-shape");
  const lines = resolveLines(
    [
      { key: "a", slug: sofa.slug, selection: selectionFromSearch(sofa, { finish: "pine-velvet", side: "left" }), qty: 2 },
      { key: "b", slug: "chair-office", selection: defaultSelection(product("chair-office")), qty: 1 },
    ],
    catalogue,
  );
  const order = buildOrder({
    id: "PP-00001",
    date: "2026-12-05T01:00:00.000Z",
    lines,
    customer: { name: "Arjun Rao", phone: "9845012345", email: "customer@pillowandpine.demo" },
    address: { line: "24, 12th Main Road, Indiranagar", city: "Bengaluru", pincode: "560038" },
    paymentProvider: "demo",
    customerEmail: "customer@pillowandpine.demo",
  });

  it("starts as pending and keeps the exact configuration, photo and mirroring of each item", () => {
    expect(order.status).toBe("pending");
    expect(order.items[0]).toMatchObject({
      name: "Ridge L-Shape Sofa",
      photoPath: "/products/sofa-l-shape__pine-velvet.jpg",
      mirror: true,
      qty: 2,
    });
    expect(order.items[0]?.options.map((o) => o.label)).toContain("Finish");
    expect(itemCount(order)).toBe(3);
  });

  it("totals are list prices minus each offer, per unit", () => {
    const sofaList = order.items[0]?.listPrice ?? 0;
    expect(order.subtotal).toBe(sofaList * 2 + 15900);
    expect(order.offers).toEqual([{ id: "christmas-sofa", label: "Christmas sofa offer", amount: 10000 }]);
    expect(order.total).toBe(order.subtotal - 10000);
  });

  it("shipping is free above ₹5,000 and ₹499 otherwise", () => {
    expect(shippingFor(5001)).toBe(0);
    expect(shippingFor(5000)).toBe(499);
    expect(shippingFor(1200)).toBe(499);
    expect(order.shipping).toBe(0);
  });

  it("a customer sees only the orders placed from their own account", () => {
    const guest = { ...order, id: "PP-00002", customerEmail: null };
    const other = { ...order, id: "PP-00003", customerEmail: "someone@else.demo" };
    expect(ordersOf([order, guest, other], "customer@pillowandpine.demo").map((o) => o.id)).toEqual(["PP-00001"]);
  });

  it("the timeline has four steps and an unpaid, cancelled or refunded order reaches none", () => {
    expect(timelineIndex("paid")).toBe(0);
    expect(timelineIndex("delivered")).toBe(3);
    expect(timelineIndex("pending")).toBe(-1);
    expect(timelineIndex("cancelled")).toBe(-1);
    expect(timelineIndex("refunded")).toBe(-1);
  });

  it("admin moves an order paid → processing → shipped → delivered, or cancels it", () => {
    expect(nextStatuses("paid")).toEqual(["processing", "cancelled"]);
    expect(nextStatuses("processing")).toEqual(["shipped", "cancelled"]);
    expect(nextStatuses("shipped")).toEqual(["delivered", "cancelled"]);
    expect(nextStatuses("delivered")).toEqual([]);
    expect(nextStatuses("refunded")).toEqual([]);
  });

  it("admin filters by status and searches order number or customer name", () => {
    const other = { ...order, id: "PP-00777", status: "delivered" as const, customer: { ...order.customer, name: "Meera Nair" } };
    expect(filterOrders([order, other], "all", "")).toHaveLength(2);
    expect(filterOrders([order, other], "delivered", "").map((o) => o.id)).toEqual(["PP-00777"]);
    expect(filterOrders([order, other], "all", "meera").map((o) => o.id)).toEqual(["PP-00777"]);
    expect(filterOrders([order, other], "all", "00001").map((o) => o.id)).toEqual(["PP-00001"]);
    expect(filterOrders([order, other], "pending", "meera")).toEqual([]);
  });
});

describe("admin product edits", () => {
  it("the catalogue is seeded from the 8 products", () => {
    expect(mergeCatalogue(NO_OVERRIDES).products.map((p) => p.slug)).toEqual(PRODUCTS.map((p) => p.slug));
    expect(PRODUCTS).toHaveLength(8);
  });

  it("an edit overrides the seed product and shows in the store", () => {
    const edited = { ...product("sofa-3-seater"), basePrice: 41000 };
    const c = mergeCatalogue(withProduct(NO_OVERRIDES, edited, "sofa-3-seater"));
    expect(c.getStoreProduct("sofa-3-seater")?.basePrice).toBe(41000);
    expect(c.products).toHaveLength(8);
  });

  it("a hidden product disappears from the store but stays in the admin list", () => {
    const hidden = { ...product("recliner"), status: "hidden" as const };
    const c = mergeCatalogue(withProduct(NO_OVERRIDES, hidden, "recliner"));
    expect(c.getStoreProduct("recliner")).toBeUndefined();
    expect(c.getProduct("recliner")?.status).toBe("hidden");
    expect(c.products).toHaveLength(7);
    expect(resolveLines([{ key: "k", slug: "recliner", selection: defaultSelection(hidden), qty: 1 }], c)).toEqual([]);
  });

  it("a deleted product is gone, and a new product with a new type is added", () => {
    const draft = { ...emptyDraft("tables", "__new__"), name: "Slab Side Table", slug: "table-side", newType: "Side Table", shortDescription: "A small table.", basePrice: "8900", w: "45", d: "45", h: "50" };
    draft.finishes = [{ id: "oak", label: "Natural Oak", colour1: "#C9A77C", colour2: "", delta: "0" }];
    const { product: added, newType } = fromDraft(draft);
    const c = mergeCatalogue(withProduct(withoutProduct(NO_OVERRIDES, "table-coffee"), added, undefined, newType));
    expect(c.getProduct("table-coffee")).toBeUndefined();
    expect(c.getProduct("table-side")?.typeIds).toEqual(["side-table"]);
    expect(c.getCategory("tables")?.types.map((t) => t.name)).toContain("Side Table");
    expect(c.all).toHaveLength(8);
  });

  it("there is one photo slot for every finish × choice combination", () => {
    const sofa = product("sofa-3-seater");
    const slots = photoSlots(sofa);
    expect(slots).toHaveLength(3 * 2);
    expect(slots[0]?.label).toBe("Oat Linen · Solid Oak");
    expect(photoSlots(product("bed"))).toHaveLength(3 * 2 * 2);
    expect(photoSlots(product("sofa-l-shape"))).toHaveLength(3);
  });

  it("a product with a slot that has no photo cannot be Active until one is uploaded", () => {
    const sofa = product("sofa-3-seater");
    expect(missingPhotos(sofa, {})).toEqual([]);
    const draft = toDraft(sofa);
    draft.finishes = [...draft.finishes, { id: "rust-linen", label: "Rust Linen", colour1: "#A5502E", colour2: "", delta: "1000" }];
    const { product: wider } = fromDraft(draft, sofa);
    const missing = missingPhotos(wider, {});
    expect(missing.map((s) => s.label)).toEqual(["Rust Linen · Solid Oak", "Rust Linen · Black Metal"]);
    const uploaded = Object.fromEntries(missing.map((s) => [s.path, "blob:x"]));
    expect(missingPhotos(wider, uploaded)).toEqual([]);
  });

  it("editing keeps what the form does not show, and a changed slug keeps the photos", () => {
    const bed = product("bed");
    const same = fromDraft(toDraft(bed), bed).product;
    expect(same).toEqual({ ...bed, status: "active" });
    const renamed = fromDraft({ ...toDraft(bed), slug: "cedar-bed" }, bed).product;
    expect(allPhotoPaths(renamed)).toEqual(allPhotoPaths(bed));
  });

  it("a draft needs a name, a free slug, a price, sizes and a finish", () => {
    expect(validateDraft(toDraft(product("bed")), [])).toEqual([]);
    expect(validateDraft(toDraft(product("bed")), ["bed"])).toContain("Another product already uses this slug.");
    const empty = validateDraft({ ...emptyDraft("sofas", "3-seater"), finishes: [] }, []);
    expect(empty).toContain("Enter a name.");
    expect(empty).toContain("Enter a base price.");
    expect(empty).toContain("Enter W, D and H in cm.");
    expect(empty).toContain("Add at least one finish.");
  });
});
