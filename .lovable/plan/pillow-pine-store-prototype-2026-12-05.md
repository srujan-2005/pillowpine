# Pillow & Pine store prototype

A desktop-first furniture store for PILLOW & PINE ("No middle man."), built exactly to your brief: its colours, fonts, copy and sections, and nothing beyond them. No sign-in, accounts, admin or wishlist. The cart is kept in the browser and checkout is simulated.

## What you will get

1. **Home page**: offer strip, two-row header with search, category dropdowns and cart count, hero banner, "Shop by category" (8 tiles), "Bestsellers" (4 cards), "Where your money goes" price table, the three-column service line, and the pine footer.
2. **Listing page** (`/category/sofas`, `/category/all`, and search results): breadcrumb, title, product count, type chips, sort, a sticky filter sidebar that scrolls on its own (Category, Type, Price, Material, Colour, "Clear all"), a 3-column grid, and the empty state.
3. **Product page**, the main piece:
   - Photo that follows the chosen finish (crossfade), shrinks or grows to the real size and sits on the floor, with a "50 cm" scale bar, and mirrors for the L-shape's left chaise.
   - Live dimension drawings (front + top, or front + side for the bed and recliner) that redraw for every size, type and extra: deep seat, mirrored L, storage box, cable tray, lower shelf, adjustable arms, ottoman, reclined outline.
   - Configurator: type, finish swatches, size, extra, quantity, "Add to cart — ₹…" with live price, pincode check, four accordions, and "You may also like".
   - The page address carries the full configuration, so it can be reloaded or shared.
4. **Cart**: one line per configuration, correct thumbnail, all chosen options, quantity, remove, summary, empty state.
5. **Checkout and confirmation**: guest form with inline errors, UPI / Card / Pay on delivery (simulated), order summary, then a confirmation page with order ID "PP-" + 5 digits; the cart clears.
6. **All 25 images generated for you**: 24 product photos and the hero.

## Images

- Every product photo is shot the same way: one piece, straight three-quarter view, flat #F3F0E8 background, no props, so the multiply blend makes it sit cleanly in the box.
- For each product I generate the default finish first, then produce the other two finishes as recolours of that same image, so shape and position stay identical when you switch finish.
- The hero is a room scene with empty wall on the left for the headline.
- Files are saved under the exact names in your brief (`/products/{slug}__{finishId}.jpg`, `/products/hero.jpg`), so you can replace any of them later by uploading a file with the same name.
- I check each image and regenerate any that drift in shape or have an off-colour background.

## Build order

1. Colours, fonts, type scale and spacing set up as the only available styles; page title and description set for Pillow & Pine.
2. Product data for all 8 products, with factual descriptions and materials-and-care notes written from the finishes in your brief.
3. Image generation (runs alongside steps 4–6).
4. Shared pieces: Button, Swatch, SegmentedOption, ProductCard, Accordion, ProductVisual, DimensionDiagram, header, footer.
5. Home and listing pages.
6. Product page with the configuration logic and drawings.
7. Cart, checkout, confirmation.
8. Checks in the running store: every product in every configuration, cart and checkout end to end, no console errors, and a small-screen pass so nothing breaks.

## Technical details

- Stack: the project's existing React + TypeScript + Tailwind v4 setup (TanStack Start). No Lovable Cloud.
- Routes: `/`, `/category/$category` (search params: `type`, `q`, `sort`, `min`, `max`, `material`, `colour`), `/product/$slug` (validated search params: `type`, `finish`, `size`, `extra`), `/cart`, `/checkout`, `/order/$orderId`.
- Design tokens in `src/styles.css`: paper, tile, ink, muted, line, pine, white, error as the only colour utilities; radius 4px / 6px; Newsreader and IBM Plex Sans loaded via `<link>` in the root head. No shadow utilities used.
- `src/data/products.ts`: categories, types, 8 products with finishes (single or split swatch hexes, material and colour tags for filters), sizes with dimensions, extras, price deltas.
- `useProductConfig(product)`: reads and writes the URL params and derives image path, scale (selected width ÷ largest width), mirror flag, dimensions, drawing flags and total price. ProductVisual, DimensionDiagram, the price and the add-to-cart button all read from it.
- DimensionDiagram: one SVG renderer per product shape, drawn proportionally from the derived dimensions, with shared dimension-arrow and hatch helpers.
- Cart: a small store backed by localStorage, read after the page loads in the browser to avoid server/browser mismatch; line identity = slug + full configuration. The last placed order is kept in the browser for the confirmation page.
- Checkout validation with the existing react-hook-form and zod.
- Tests for the rules that decide money and delivery: price totals per configuration, photo scale (Queen 168 ÷ King 198), pincode rule (560…), price-breakdown percentages, cart line merging.
- Images saved in `public/products/` as the brief specifies.

## Things I will write that are not word-for-word in your brief

Only where the brief asks for them or a page cannot work without them: product short descriptions, materials-and-care bullets, the "Delivery & returns" accordion text (drawn from the service line: free delivery and assembly in Bengaluru, 30-day returns), form labels and validation messages, and filter labels. I will list these when done so you can replace them.
