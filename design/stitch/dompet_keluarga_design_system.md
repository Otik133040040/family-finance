---
name: "Dompet Keluarga"
description: "Warm, trustworthy light-mode design system for an Indonesian family finance tracker built around teal clarity and semantic money colors."
---

## Overview

**Dompet Keluarga** is a friendly, modern family finance tracker designed for Indonesian households. The visual language balances approachable warmth with crisp financial clarity: generous white space, soft 16px rounded cards, subtle ambient shadows, and unmistakable color coding for money movement (green for income, red for expenses, blue for transfers).

The interface speaks to everyday family members—parents and partners managing monthly budgets, bills, savings goals, and investments together—so every number is scannable at a glance and every action feels calm and reassuring.

## Colors

The palette anchors on the brand's signature **Teal** (`#0F9D8A`) for primary brand moments, active navigation, and highlights, paired with a WCAG AA contrast-safe **Deep Teal** (`#00685B`) for text-bearing primary buttons and labels. Surfaces stay bright and airy (`#F5FBF8` canvas with `#FFFFFF` cards) to keep financial data effortless to read.

- **Brand Teal (`brand-teal`)**: `#0F9D8A` — Used for brand accents, active tab indicators, floating action buttons, and chart highlights.
- **Income (`income`)**: Green tones for incoming salary, bonuses, and positive investment gains.
- **Expense (`expense`)**: Red tones for spending, bills, and negative returns.
- **Transfer (`transfer`)**: Blue tones for wallet-to-wallet transfers and neutral money movement.
- **Warning (`warning`)**: Warm orange tones for budgets approaching 80% capacity and upcoming bill alerts.

```yaml
colors:
  brand-teal: "#0F9D8A"
  brand-teal-soft: "#E6F7F5"
  income: "#15803D"
  income-container: "#DCFCE7"
  on-income-container: "#14532D"
  expense: "#DC2626"
  expense-container: "#FEE2E2"
  on-expense-container: "#7F1D1D"
  transfer: "#2563EB"
  transfer-container: "#DBEAFE"
  on-transfer-container: "#1E3A8A"
  warning: "#C2410C"
  warning-container: "#FFEDD5"
  on-warning-container: "#7C2D12"
  cat-food-bg: "#FEF3C7"
  cat-food-fg: "#B45309"
  cat-transport-bg: "#E0F2FE"
  cat-transport-fg: "#0369A1"
  cat-bills-bg: "#FCE7F3"
  cat-bills-fg: "#BE185D"
  cat-edu-bg: "#EDE9FE"
  cat-edu-fg: "#6D28D9"
  cat-health-bg: "#DCFCE7"
  cat-health-fg: "#15803D"
  cat-shopping-bg: "#FFEDD5"
  cat-shopping-fg: "#C2410C"
  light:
    primary: "#00685B"
    on-primary: "#FFFFFF"
    primary-container: "#D6F5EF"
    on-primary-container: "#003730"
    secondary: "#3E665D"
    on-secondary: "#FFFFFF"
    secondary-container: "#BDE9DE"
    on-secondary-container: "#1B3D36"
    tertiary: "#95442C"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDBD1"
    on-tertiary-container: "#5C1906"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F5FBF8"
    on-background: "#171D1B"
    surface: "#F5FBF8"
    surface-dim: "#D6DBD8"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF5F2"
    surface-container: "#EAEFEC"
    surface-container-high: "#E4E9E6"
    surface-container-highest: "#DEE4E1"
    on-surface: "#171D1B"
    surface-variant: "#D8E5E1"
    on-surface-variant: "#4A5653"
    outline: "#6D7A76"
    outline-variant: "#DCE4E1"
    inverse-surface: "#2C3230"
    inverse-on-surface: "#ECF2EF"
    inverse-primary: "#65DAC4"
```

## Typography

**Inter** is used across all roles for clean, friendly, and highly legible numerals and Indonesian copy. All currency figures, percentages, and dates use `tabular-nums` so columns and lists align cleanly.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

Mobile-first single-column fluid layout sized for iPhone (`390px` viewport), with `16px` horizontal page padding (`page-margin`), `16px` vertical rhythm between sections, and generous `16px` internal card padding. Bottom-tabbed screens reserve `96px` bottom clearance so content never hides behind the persistent tab bar and center `+` button.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 20px
  page-margin: 16px
```

## Elevation & Depth

Cards sit on a clean `#FFFFFF` (`surface-container-lowest`) plane over a soft mint-tinted `#F5FBF8` (`background`) canvas. Hierarchy relies on gentle ambient shadows (`0 2px 12px rgba(23, 29, 27, 0.05)`) and subtle `1px` `outline-variant` hairlines rather than heavy borders or dark drop shadows. The center `+` tab bar button and bottom sheets use elevated soft shadows to signal interactivity.

## Shapes

Friendly, approachable geometry: `16px` (`rounded-lg`) is the signature radius for all cards, wallet tiles, and insight banners; `12px` (`rounded-md`) for list rows, inputs, and category icon tiles; `24px` (`rounded-xl`) for bottom sheets; and `9999px` (`rounded-full`) for pills, avatars, progress bars, and the center `+` action button.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel light, responsive, and calm. Tap states and tab switches complete in `120ms`, while bottom sheets and progress bar fills ease smoothly over `250ms`. Only `transform`, `opacity`, and color properties animate.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone**: Warm, encouraging, and clear—like a helpful family financial partner. Never judgmental about overspending; instead, surface gentle, actionable insights (e.g., *"Pengeluaran makan naik 30% dari bulan lalu"*).
- **Language**: All UI labels, navigation, categories, and sample data are written in natural, everyday **Bahasa Indonesia** (sentence case for headings and body, concise 1–2 word labels for tabs and chips).
- **Currency & Numbers**: Indonesian Rupiah formatted without decimals and with dot thousand separators: `Rp1.500.000`, `+Rp8.500.000`, `-Rp45.000`.
- **Dates**: Indonesian short dates such as `14 Des 2026`, `Hari ini`, `Kemarin`, and `Jatuh tempo 20 Des`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
