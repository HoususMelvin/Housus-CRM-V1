# UI Page Guide: Login & Accept Invite

Routes: `/auth/login`, `/auth/accept-invite`. Functional spec: [Auth & Onboarding](../modules/01-auth-onboarding.md). Brand tokens: [00-brand-guide.md](00-brand-guide.md).

## Layout

Centered single-column card, max-width ~380px, vertically centered on an ivory (`--color-ivory`) background — no dashboard chrome (no sidebar/nav, this is pre-authentication). Wordmark (Canela Light, navy, wide letter-spacing) sits above the card, echoing the business-card lockup.

```
┌───────────────────────────────┐
│           HOUSUS              │  ← Canela Light, navy, centered
│  ─────────────────────────    │  ← thin sand divider
│                                │
│   Sign in                     │  ← h1, Canela Light
│   [ Email            ]        │  ← Avenir Next input, stone border
│   [ Password         ]        │
│   [   Sign in (navy)  ]        │  ← primary button
│                                │
└───────────────────────────────┘
```

## Login page

- Title: "Housus — Sign in" (Canela Light, navy).
- Two Avenir Next inputs (email, password), stone 1px border, ivory fill, navy text, 6px radius.
- Primary button (navy fill, ivory text): "Sign in."
- No "Sign up" link anywhere on this page — invite-only, per [Auth & Onboarding](../modules/01-auth-onboarding.md). If a link is needed at all, it's "Trouble signing in? Contact your Team Lead" in small stone/navy-60% text, not a registration path.

## Accept-invite page

- Title: "Set your password" (Canela Light).
- Single password input.
- Primary button: "Activate account."
- On success, redirect to `/dashboard` (Agent/Team Lead) — no intermediate "welcome" screen needed; the dashboard itself is the welcome.
- Invalid/expired token state: replace the form with a quiet message — "This invite link is no longer valid. Ask your Team Lead or Admin to send a new one." — in Avenir Next, stone-bordered notice card, no red/alarm styling (this is a normal expected state, not an error).

## States

- Loading (auth check in flight): no spinner-heavy treatment — a simple centered wordmark fade is enough, consistent with "quiet luxury" restraint.
- Field validation error: text below the input in the muted brick red (`#B5484B`), never a red border glow or shake animation.
