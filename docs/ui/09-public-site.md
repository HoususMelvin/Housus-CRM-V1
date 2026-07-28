# UI Page Guide: Public Site

Visual/layout spec for every page in the public marketing site. Functional spec: [Public Site Design](../superpowers/specs/2026-07-27-public-site-design.md). Brand tokens: [00-brand-guide.md](00-brand-guide.md).

Unlike the CRM dashboard ([02-dashboard-shell.md](02-dashboard-shell.md)), this surface **is** the brand's photography showcase — full-bleed imagery, generous white space, mobile-first. The dashboard's dense-utility rules (navy sidebar, compact rows) don't apply here; this is the marketing/splash context the brand guide explicitly reserves photography direction for.

## Shared shell

```
┌───────────────────────────────────────────────────────────┐
│  HOUSUS        Listings  New Dev  Agents  Insights  About  │  ← sticky header, ivory, sand
│                                              Contact  [Buy▾]│    underline on active/hover
├───────────────────────────────────────────────────────────┤
│                                                             │
│                     [ page content ]                       │
│                                                             │
├───────────────────────────────────────────────────────────┤
│  HOUSUS          Curated Homes. Timeless Investments.       │  ← footer, navy bg, ivory/sand
│  Listings · New Developments · Agents · Insights · About    │    text (mirrors brand sheet's
│  Contact · © Housus                                         │    closing navy band)
└───────────────────────────────────────────────────────────┘
```

- Header: transparent-over-hero on Home (ivory text/logo on the hero photo), solid ivory background with navy text once scrolled or on any other page. Wordmark in Canela Light letter-spaced caps, exactly as the logo lockup.
- Nav links: Avenir Next, navy (or ivory on transparent header), sand underline on hover/active — same "current location" accent rule as the dashboard nav.
- Mobile (\<768px): header collapses to wordmark + hamburger; nav becomes a full-height ivory drawer, sand divider between links, "Contact" as a filled navy button at the bottom of the drawer.

## Home (`/`)

```
┌───────────────────────────────────────────────────────────┐
│ [ full-bleed hero photo, navy gradient overlay bottom third]│
│   Curated Homes.                                            │
│   Timeless Investments.            (Canela Light, ivory, 40px)│
│   [ Quick inquiry: Buy▾  Area  Name  Phone   [Inquire →] ]  │  ← ivory card, floats over
│                                                               │    hero's bottom edge
├───────────────────────────────────────────────────────────┤
│  Recently Listed                              [View all →] │  ← h2 Canela, sand rule under
│  [card] [card] [card]                                       │    3-up grid, listing cards
├───────────────────────────────────────────────────────────┤
│  New Developments                             [View all →] │
│  [ one large featured project card, photo + name + CTA ]    │
├───────────────────────────────────────────────────────────┤
│  Meet the Team                                [View all →] │
│  [agent] [agent] [agent]                                    │
├───────────────────────────────────────────────────────────┤
│  Market Insights                              [Read more →]│
│  [article] [article]                                        │
├───────────────────────────────────────────────────────────┤
│  "Curated. Trusted. Timeless. Personal. Elevated."           │  ← About teaser, centered,
│  One line on Housus' approach.        [Learn more about us] │    ivory bg, sand rule above
└───────────────────────────────────────────────────────────┘
```

Quick-inquiry card: ivory fill, stone border, soft shadow (the one place this site allows a slightly stronger shadow than the flat dashboard cards, since it floats over a photo). Submit button: primary navy/ivory per brand conventions. On success, the card's contents swap in-place to a short confirmation line — no modal, no page navigation.

## All Listings (`/listings`)

```
┌───────────────────────────────────────────────────────────┐
│  All Listings                          (Canela Light, h1)  │
│  ─────────────────────────────────────── (sand rule)       │
│  [Area ▾] [Price ▾] [Bed ▾] [Buy/Rent/Sell ▾] [Category ▾] │  ← filter bar, ivory pills,
│                                                               │    stone border, sand when
├───────────────────────────────────────────────────────────┤    active/selected
│  [card]      [card]      [card]                             │
│  [card]      [card]      [card]      ← responsive grid,     │
│  [card]      [card]      [card]        3-col desktop /      │
│                                          1-col mobile        │
└───────────────────────────────────────────────────────────┘
```

- Card: photo (4:3), category badge top-left corner (sand fill for "New Development", navy-outline for "Resale"), price (Avenir Next Medium, navy), area + size (small, stone/navy-60%).
- Empty state: centered, single line in Avenir Next, stone-60% — "No listings match these filters." + a "Clear filters" text link. No illustration, keep it quiet.

## Listing Detail (`/listings/[id]`)

```
┌───────────────────────────────────────────────────────────┐
│  [ photo gallery — large primary + thumbnail strip below ] │
├───────────────────────────────┬─────────────────────────────┤
│  Title                        │  [ Request this property ]  │
│  RM price · size · bed/bath   │  ivory card, stone border:   │
│  Area, location                │  Name / Email / Phone / Msg  │
│                                │  [ Send inquiry → ]          │
│  Description (Avenir Next,    │                              │
│  body copy, 2-col measure)    │  ── Listing Agent ──         │
│                                │  [monogram] Name             │
│                                │  ★ 4.8 · Responds ~2 hrs     │
│                                │  [ View agent profile → ]    │
└───────────────────────────────┴─────────────────────────────┘
```

Single column, form stacked below content on mobile. The inquiry form pre-fills nothing about the property visibly (property_id is passed silently) — visitor only fills their own contact details.

## New Developments (`/new-developments`)

```
┌───────────────────────────────────────────────────────────┐
│  New Developments                                           │
│  ─────────────────────────────────────                     │
│  [ FEATURED — large hero card: photo, project name, area,   │
│    launch/status line, [ View project → ] ]                 │  ← is_featured=true rows,
│  [ second featured card if >1 ]                              │    full-width or 2-up
├───────────────────────────────────────────────────────────┤
│  [card] [card] [card]   ← remaining new_development rows,   │
│  [card] [card] [card]      same card style as All Listings  │
└───────────────────────────────────────────────────────────┘
```

Featured card is visually distinct (larger, more photo, project-story framing) from the standard grid card — this is deliberate per your instruction that "featured" only ever appears here, and it should read as a showcase, not just a bigger listing card.

## Agents (`/agents`)

```
┌───────────────────────────────────────────────────────────┐
│  Our Agents                                                 │
│  ───────────────────────────────────                       │
│  [Area ▾] [Specialty ▾]                    ← optional light │
│                                                filter row    │
├───────────────────────────────────────────────────────────┤
│  ┌─────────┐  ┌─────────┐  ┌─────────┐                     │
│  │[monogram]│  │[monogram]│  │[monogram]│  ← 3-up card grid  │
│  │ Name     │  │ Name     │  │ Name     │                   │
│  │ ★ 4.8    │  │ ★ 4.6    │  │ ★ 5.0    │                   │
│  │ Mont Kiara, KLCC       │  ← coverage chips, sand outline  │
│  │ Buy · Rent             │  ← specialty tags, navy text     │
│  │ 12 deals · ~2hr resp.  │                                  │
│  └─────────┘  └─────────┘  └─────────┘                      │
└───────────────────────────────────────────────────────────┘
```

Monogram avatar: navy circle, ivory initials, Canela Light — a deliberate brand-consistent stand-in, not a generic placeholder icon. Entire card is a click target through to `/agents/[id]`.

## Agent Detail (`/agents/[id]`)

```
┌───────────────────────────────────────────────────────────┐
│  [monogram, large]   Name                                   │
│                       ★ 4.8 · 12 deals · Responds ~2 hrs     │
│                       Mont Kiara · KLCC · Bangsar (chips)    │
│                       Buy · Rent (specialty tags)            │
│                       Housus agent since 2023                │
├───────────────────────────────────────────────────────────┤
│  About                                                       │
│  [ bio paragraph, Avenir Next body ]                          │
├───────────────────────────────────────────────────────────┤
│  Client Feedback                                              │
│  ┌───────────────────────────────────────────────────────┐ │
│  │ ★★★★★  "Quote from a published review."      — Client  │ │
│  └───────────────────────────────────────────────────────┘ │
│  [ repeat per published review, or: ]                        │
│  "New to Housus — check back soon for client feedback."      │  ← empty state, quiet,
│                                                                 │    Avenir Next, stone-60%
└───────────────────────────────────────────────────────────┘
```

Stars: sand-filled glyphs per the brand guide's "rating stars" use of the sand token. No numeric-only fallback — always render the star row plus the number.

## Market Insights (`/market-insights`)

```
┌───────────────────────────────────────────────────────────┐
│  Market Insights                                             │
│  ───────────────────────────────────                        │
│  [ article ]   image, title (Canela), excerpt, "Read more →"│
│  [ article ]                                                 │
│  [ article ]   ← single-column list or 2-up card grid        │
└───────────────────────────────────────────────────────────┘
```

Static content only — no filter/search chrome, keep this page simple since it's a small hardcoded set for this build.

## About Us (`/about`)

```
┌───────────────────────────────────────────────────────────┐
│  [ hero photo band, shorter than Home's ]                   │
│  About Housus                        (Canela Light)         │
│  [ mission paragraph ]                                       │
├───────────────────────────────────────────────────────────┤
│  Curated   Trusted   Timeless   Personal   Elevated          │  ← 5 brand-essence icons +
│  [icon]    [icon]    [icon]     [icon]     [icon]            │    one-line captions, lifted
│  caption   caption   caption    caption    caption           │    directly from brand sheet
└───────────────────────────────────────────────────────────┘
```

## Contact (`/contact`)

```
┌───────────────────────────────────────────────────────────┐
│  Get in Touch                                                │
│  ───────────────────────────────────                        │
│  ┌─────────────────────────┐   Company info:                │
│  │ Name                     │   Address line                │
│  │ Email                    │   Phone                        │
│  │ Phone                    │   Hours                        │
│  │ Buy / Rent / Sell ▾      │                                │
│  │ Message                  │                                │
│  │ [ Send message → ]       │                                │
│  └─────────────────────────┘                                │
└───────────────────────────────────────────────────────────┘
```

Two-column on desktop (form left, company info right), stacked single-column on mobile — form first.

## Responsive summary

Mobile-first throughout, opposite of the dashboard's desk-tool assumption: hamburger nav, single-column grids below 768px, hero text scales down (~28px Canela on mobile vs. 40px desktop), quick-inquiry card on Home goes full-width and un-floats (sits below the hero rather than overlapping it) below 600px.
