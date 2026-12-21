# Housus — Brand Guide (Design Tokens)

Source: `Housus_Brand Guidelines.pdf` (final brand guidelines). Applies to every screen in [docs/ui/](.). Functional module docs live in [docs/modules/](../modules/00-overview.md).

## Essence

Warm, established, and quietly confident — curated luxury residences in Kuala Lumpur without relying on gold.

## Colour palette

| Token | Hex | Proportion | Use |
|---|---|---|---|
| `paper` / `bone` | `#EFE6DA` | 50% | Backgrounds; text and logo on Oxblood, Rich Mahogany, or Onyx |
| `mahogany` (Rich Mahogany) | `#2E0F10` | 25% | Full-bleed sections, covers, headlines on Bone |
| `oxblood` / `accent` | `#4E1B23` | 15% | Signature backgrounds, primary buttons, highlights |
| `taupe` | `#B8A897` | 5% | Text on Rich Mahogany, Oxblood, and Onyx; fine dividers |
| `ink` / `onyx` | `#0B0909` | 5% | Body text, fine lines, and details |

Semantic status colours (desaturated, for CRM lead temperature & SLA indicators only):

| Semantic | Hex | Use |
|---|---|---|
| `brick` (Hot / urgent) | `#B5484B` | Lead temperature "hot" badge, SLA-overdue flag |
| Warm | `#C9B28A` | Lead temperature "warm" badge |
| `slate` (Cold / neutral) | `#8B99AE` | Lead temperature "cold" badge |
| `sage` (Success / verified) | `#5B7A5E` | Verified listing, approval confirmation |

## Typography

- **Brand Typeface — Canela Light (`--font-serif`)**: headlines, display text (capitals, tracking 50), and the `HOUSUS` wordmark.
- **Supporting Typeface — Termina Medium (`--font-display`)**: subheadings, navigation, buttons, and short highlighted lines (tracked capitals, tracking 200).
- **Body Typeface — Proxima Nova Light (`--font-sans`)**: body copy, property descriptions, brochures, emails, and longer reading (sentence case, tracking 0). *(Public site currently falls back to Metropolis until Proxima Nova webfont files are added to `assets/fonts/`.)*

## Component conventions

- **Primary button**: Oxblood (`#4E1B23`) fill, Bone (`#EFE6DA`) text, Rich Mahogany (`#2E0F10`) hover.
- **Secondary/ghost button**: Bone/surface fill, Onyx border + text.
- **Destructive action**: outline only, muted brick red text/border — never a saturated alarm fill.
- **Dark surfaces**: Rich Mahogany (`#2E0F10`), Oxblood (`#4E1B23`), or Onyx (`#0B0909`) paired with Bone (`#EFE6DA`) or Taupe (`#B8A897`) text.
