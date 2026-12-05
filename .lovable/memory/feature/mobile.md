---
name: Mobile and iPhone Safari
description: Phone/tablet breakpoints, the phone layout of each page, and the iOS Safari rules every change must keep
type: feature
---
- Phone is below 768px, tablet 768–1279px, desktop unchanged. Same design system, colours, fonts and content on every size; no new features for mobile.
- iOS Safari (16+): zoom stays enabled; full heights use dvh; fields are at least 16px text on phones; safe-area padding on header, bottom bars and the menu; hover effects only where the device hovers, and anything on hover also works on tap; tap targets at least 44 × 44px; the page never scrolls sideways; storage failures (private browsing) never crash the store; photo upload then says "Uploads aren't available in private browsing."
- Header (phone): offer strip shows one message at a time, changing every 4s; menu button left, wordmark centred 20px, search and cart right; search opens a field under the header; the menu is a full-height panel from the left with categories as accordion rows, then Journal, then My account / Sign in.
- Home (phone): banner 520px, text above the photo, swipe to change, arrows hidden, waits 8s after a swipe or tap; category tiles are a swipeable row of 110px tiles (tablet 4 × 2); bestsellers 2 columns; section spacing 56px, side padding 16px; footer Shop and Help collapse.
- Listing (phone): sticky Filter / Sort bar under the header; filters are a full-height sheet with "Clear all" / "Show {n} products"; 2 columns, 12px gap; card swatches 20px, and tapping one swaps the card photo instead of opening the product.
- Product (phone): photo, then choices, then dimensions; swatches 44px; options two per row; bottom bar with total and "Add to cart" replaces the inline button; swiping the photo does nothing.
- Cart: bottom bar with total and "Checkout". Checkout: one column, closed "Show order summary · ₹…" block on top. Account: tabs across the top. Journal: featured post stacks, body 17px. Tables scroll sideways inside their own box.
- Admin (phone): top bar with a menu button, stats 2 per row, tables scroll, forms one column. Usable, not polished.
