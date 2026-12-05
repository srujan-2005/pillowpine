<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- **Design tokens.** `src/styles.css` defines the only colours, radii and type utilities (`text-h1`, `text-label`, `container-page`, `rounded-btn`, `rounded-box`); the default Tailwind palette and shadows are removed on purpose. Why: the brand brief forbids any other colour, shadow or radius.
- **Catalogue data.** All products, options and price deltas live in `src/data/products.ts`. Why: one place to change the range.
- **Configuration logic.** `src/lib/config.ts` holds the pure selection → derived config functions (price, photo path, mirror, dimensions, drawing flags); `src/hooks/useProductConfig.ts` is the only place the product page reads or writes its state, and the state is the URL search params. Why: visual and price can never disagree, and a configuration can be shared by link.
- **Search params.** Routes pass zod v4 schemas straight to `validateSearch` with `.default(x).catch(x)`; do not add `@tanstack/zod-adapter`. Why: the adapter is typed for zod v3 and turns search types into `any` here.
- **Cart.** `src/lib/cart.ts` is a localStorage store read through `useSyncExternalStore` with an empty server snapshot; cart lines store only slug + selection and are re-derived from the live catalogue. Why: no backend, no hydration mismatch, prices cannot go stale.
- **Options.** Besides the finish, a product's choices are generic option groups (`Product.options`); a group's id is its URL param and its selection key, and `inPhoto: false` marks a group with no photos of its own (it mirrors instead). Why: adding or removing an option is a data change only.
- **Product photos.** Files are `public/products/{slug}__{finishId}[__{choiceId} per `inPhoto` group, in `options` order].jpg`, square, on a white background, shown with multiply blend; `photoPath`/`allPhotoPaths` in the data file are the only place paths are built, and photos are never scaled. Why: every combination shows its own real photo, and a test fails when a file is missing.
- **Rule tests.** Store rules are tested in `src/test/store-rules.test.ts`, payment, stock and refund rules in `src/test/payment-rules.test.ts`. Why: these decide what the customer is charged and shown.
- **Offers.** `src/data/offers.ts` is the only place a discount is defined or applied; `deriveConfig` exposes `listPrice`, `offers` and `unitPrice` (after offers), and every total comes from `orderTotals` in `src/lib/orders.ts`. Why: product page, cards, cart, checkout and confirmation can never show different prices.
- **Festive colour.** The `festive` token is used only on the Christmas banner slides and offer labels/notes. Why: the owner limits the seasonal colour to those places.
- **Home banner.** `HeroCarousel.tsx` auto-advances only without reduced-motion, waits on hover/focus, and stops once a control is used. Why: a timed banner must be stoppable without a pointer.
- **Journal.** Posts live in `src/data/journal.ts` as typed paragraph and table blocks (no HTML or Markdown); covers are product photo file names. Why: a post is a data change only.
- **Browser stores.** Persisted browser state goes through `createLocalStore` (`src/lib/localStore.ts`); pages whose forms start from stored values render only after `useHydrated()`. Why: no hydration mismatch, and a form never starts from seed data.
- **Live catalogue.** `src/data/products.ts` is seed data; components read `useCatalogue()` (`src/lib/catalogue.ts`), and pure functions take the catalogue or categories as an argument. Store pages use `products`/`getStoreProduct` (active only), admin uses `all`/`getProduct`. Why: admin edits and hidden products must show in the store.
- **Uploaded photos.** Admin uploads live in IndexedDB keyed by the photo path they replace (`src/lib/photos.ts`); product images resolve through `useUploadedPhotos()` first. Why: an upload and a shipped file are interchangeable per slot.
- **Orders.** `src/lib/orders.ts` saves each order as a frozen snapshot; order pages render the snapshot, never the live catalogue. Why: later product edits must not change past orders.
- **Payments.** `src/lib/payments.ts` holds every order/payment/stock rule as pure functions of one `Db`; pages change them only through `paymentApi`. Why: testable, and movable to a server.
- **Gateway.** Only `src/lib/paymentProvider.ts` knows the gateway. Why: a real one replaces one file.
- **Money units.** Catalogue and orders are rupees; `Payment.amount` is integer paise. Why: gateways take paise.
- **Gateway colours.** `gw-*` tokens only in `PaymentModal.tsx` and the Pay button. Why: owner's limit.
- **Demo auth.** `src/lib/auth.ts` has two fixed accounts and a browser session; `/account` and `/admin` are `ssr: false` layouts whose `beforeLoad` redirects to `/login`. Pages only: replace with real auth before storing real data. Why: backend-free prototype.
- **Admin layout.** `__root.tsx` drops the store header and footer for `/admin`; product form rules live in `src/lib/productForm.ts`. Why: own shell, testable rules.
- **Mobile.** Phone (<768px) uses `max-md:` only; Safari rules: `src/AGENTS.md`.
