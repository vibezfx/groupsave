## What's broken

The current `TestimonialCarousel` renders `IconQuote` as garbled glyphs (stroke rendering issue on the `-scale-x-100` mirrored Tabler icon) and only displays one short line of copy — the section feels empty and off.

## Fix

Replace it with the existing `Testimonial02` component (already in `src/pages/landing/components/testimonial-02.tsx`). It's a large, centered, crossfade quote with the shared `AutoplayNav` progress dots — no decorative icon to break, cleaner premium feel, already used elsewhere.

### Steps

1. **`src/pages/landing/index.tsx`** — swap `TestimonialCarousel` for `Testimonial02`. Map each `LandingTestimonial` (`author`, `title`, `company`, `quote`) into the shape `Testimonial02` expects (`name`, `initials`, `title`, `company`, `quote`) inline in the page.

2. **`src/data/seed.ts`** — rewrite the three quotes so each wraps to exactly two lines at the component's display size (roughly 60–75 characters per quote at the `sm:text-4xl lg:text-5xl` scale inside `max-w-4xl`). Keep the same voice and authors:
   - Maya R — a two-line quote about no longer digging through a spreadsheet to remember teammates.
   - Tom K — a two-line quote about the birthday calendar being the hook that got the whole team using it.
   - Priya S — a two-line quote about replacing the neglected Notion table their team had been avoiding.

3. **`src/pages/landing/components/testimonial-02.tsx`** — tighten `max-w-4xl` → `max-w-3xl` on the quote container so the two-line break is stable across desktop and tablet, and keep `text-balance` so both lines are roughly equal length.

4. Delete `src/pages/landing/components/testimonial-carousel.tsx` (no other consumers).

5. Verify with a Playwright screenshot at 1280 wide and 390 wide (mobile) that each of the three quotes renders as two lines with no clipped icon.

### Files touched

- `src/pages/landing/index.tsx` — swap component + inline data mapping
- `src/data/seed.ts` — rewrite three quote strings
- `src/pages/landing/components/testimonial-02.tsx` — `max-w-4xl` → `max-w-3xl`
- `src/pages/landing/components/testimonial-carousel.tsx` — delete
