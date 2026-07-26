# Housus — Brand Guide (Design Tokens)

Source: "Logo System 01 — Quiet Luxury" brand sheet. Applies to every screen in [docs/ui/](.). Functional module docs live in [docs/modules/](../modules/00-overview.md).

## Essence

Timeless. Understated. Curated homes and trustworthy guidance for discerning buyers. Brand pillars: **Curated, Trusted, Timeless, Personal, Elevated.**

## Colour palette

| Token | Hex | Use |
|---|---|---|
| `--color-navy` (Midnight Navy) | `#1E2C52` | Primary text, headers, primary buttons, sidebar/nav background |
| `--color-ivory` (Warm Ivory) | `#F8F6F2` | App background, card fill |
| `--color-sand` (Champagne Sand) | `#C9B28A` | Accent — badges, active states, dividers, icons on dark backgrounds, rating stars |
| `--color-stone` (Stone) | `#D9D7D2` | Borders, disabled states, secondary dividers, placeholder fills |

No other colours in the base palette. Status colours (SLA countdown red, hot/warm/cold badges) are the **only** sanctioned departures — keep them desaturated and paired with the palette above rather than stock red/yellow/green:

| Semantic | Hex | Use |
|---|---|---|
| Hot / urgent | `#B5484B` (muted brick red) | Lead temperature "hot" badge, SLA-overdue flag |
| Warm | `#C9B28A` (sand, reused) | Lead temperature "warm" badge |
| Cold / neutral | `#8B99AE` (muted slate blue) | Lead temperature "cold" badge |
| Success / verified | `#5B7A5E` (muted sage) | Verified listing, approval confirmation |

## Typography

- **Primary — Canela Light** (serif): page titles (`h1`), section headers, the wordmark, hero/marketing copy. Wide letter-spacing on all-caps labels (see logo lockup: `H O U S U S`).
- **Secondary — Avenir Next Regular** (sans): body copy, labels, table data, form inputs, buttons. This carries essentially all dashboard UI — Canela is reserved for page-level titles only, never for dense data tables or button labels.
- Scale: `h1` 28–32px Canela Light, `h2` 18–20px Avenir Next Medium, body 14–15px Avenir Next Regular, small/meta 12px Avenir Next Regular in Stone-on-Ivory or Navy at 60% opacity.

## Iconography

Minimal, architectural, consistent line weight (the house/door mark, key, pin, document, column icons on the sheet). No filled/solid icon sets, no multi-colour icons — single-colour line icons only, navy on light backgrounds, sand or ivory on navy backgrounds.

## Photography direction (marketing surfaces only, not dashboard)

Natural light, clean architectural compositions, warm neutrals. Not used inside the Agent/Team Lead/Admin dashboards (those are data-dense utility screens) — reserved for the future Client App and any marketing/login splash.

## Component conventions derived from the palette

- **Primary button**: navy fill, ivory text, no rounded-pill (soft rounded-rectangle, ~6px radius) — matches the restrained, architectural logo geometry.
- **Secondary/ghost button**: ivory fill, navy border + text.
- **Destructive action** (decline, reject): outline only, muted brick red text/border — never a solid red fill; the brand doesn't do saturated alarm colours.
- **Cards**: ivory fill, stone 1px border, no drop shadow or a very soft one — flat, quiet, not glossy.
- **Active/selected state** (nav item, selected tab): sand underline or left-border accent on navy — this is the brand's one accent colour, so reserve it for "this is where you are" signals, not decorative use.
- **Sidebar/top nav**: navy background, ivory/sand text — the one place navy is a background rather than text colour, mirroring the signage/business-card applications on the brand sheet.

## Tone of voice (copy on every screen)

Refined, knowledgeable, discreet, approachable, inspiring. Avoid urgency-hype language even on SLA countdowns — "Respond by 3:45 PM" not "HURRY, 12 MINUTES LEFT!".
