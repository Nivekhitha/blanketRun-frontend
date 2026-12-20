# Blanket Run — Design System ("Winter Dispatch Board")

Aesthetic direction: **Winter Dispatch Board** — warm paper-white surfaces, deep teal as the dominant color, marigold as the single accent, and charcoal neutrals. Calm, practical, and humane, inspired by printed municipal dispatch sheets and wool blanket relief ledgers.

## 1. Color Tokens (CSS Variables)

| Token | Value | Role | Contrast Notes |
| --- | --- | --- | --- |
| `--color-canvas` | `#FAF8F4` | Main paper-white background | Base neutral canvas (60%) |
| `--color-surface` | `#FFFFFF` | Elevated single-level panel & dialog | Subtle warmth against canvas |
| `--color-surface-subtle` | `#F2EFE9` | Recessed strips, skeletons, inactive tabs | Bordered hairline contrast |
| `--color-border` | `#DFD9CE` | Hairline dividers & control outlines | 1px structural rules |
| `--color-border-strong` | `#C7BFB0` | Hover & form input borders | Clear interactive edges |
| `--color-ink` | `#1E2424` | Primary charcoal text | > 14:1 on canvas |
| `--color-ink-secondary` | `#4A5555` | Supporting copy & descriptions | ~7.1:1 on canvas |
| `--color-ink-muted` | `#5C6767` | Quiet metadata & timestamps | ~5.4:1 on canvas (WCAG AA) |
| `--color-primary` | `#0F5C5C` | Dominant Deep Teal (Supply, primary CTA) | ~7.7:1 with white text |
| `--color-primary-hover` | `#0A4545` | Deep Teal pressed/hover state | ~10.8:1 with white text |
| `--color-primary-tint` | `#E6F2F2` | Soft teal selection & focus tint | Paired with `#0F5C5C` ink |
| `--color-accent` | `#C97E0A` | Single Accent Marigold (Need strokes, icons) | > 3.1:1 UI graphic on canvas |
| `--color-accent-ink` | `#8F5500` | Marigold text for light surfaces | ~5.6:1 on canvas (WCAG AA) |
| `--color-accent-tint` | `#FDF4E3` | Soft marigold notice/need tint | Paired with `#8F5500` ink |
| `--color-success` | `#1B6B46` | Delivered state & confirmations | ~5.8:1 on canvas |
| `--color-success-tint` | `#EAF4EF` | Delivered subtle surface | Paired with `#1B6B46` ink |
| `--color-warning` | `#8F5500` | Conflict & supply-limit warnings | Shared with marigold ink |
| `--color-warning-tint` | `#FDF4E3` | Warning subtle surface | Hairline border `#E5C38A` |
| `--color-danger` | `#B32E27` | Validation errors & rollbacks | ~5.5:1 on canvas |
| `--color-danger-tint` | `#FBECEB` | Error notice surface | Hairline border `#E4B3AF` |

Distribution follows the 60-30-10 rule: 60% warm paper-white canvas, 30% structural surfaces & charcoal typography, 10% deep teal & marigold semantic focus.

## 2. Spacing Rhythm (8px Base Grid)

All layout padding, margins, and gaps align to an 8px rhythm (4px micro-offsets allowed inside compact controls):
- `4px` (`0.25rem`): micro-gap between icon and label
- `8px` (`0.5rem`): tight intra-row spacing
- `16px` (`1rem`): standard container padding, form field stack
- `24px` (`1.5rem`): section breaks, dialog padding
- `32px` (`2rem`): major layout separation

## 3. Typography & Hierarchy

Three purposeful families (2+1 rule):
- **Display / Headings**: `Fraunces` (optical serif, weights 500–600) — calm, human editorial authority for brand mark, section headings, and dialog titles.
- **UI & Body Prose**: `Instrument Sans` (weights 400–600) — crisp legibility for buttons, labels, and list details.
- **Quantities, IDs & Coordinates**: `JetBrains Mono` (weights 400–600, `tabular-nums`) — aligned blanket counts, pin/task IDs, and lat/lng readouts.

### Type Scale
- Page / Brand Title: `clamp(1.25rem, 1.8vw, 1.5rem)` (`Fraunces`, 600, `-0.02em`)
- Auth Hero Title: `clamp(2rem, 3.6vw, 2.75rem)` (`Fraunces`, 600, `-0.025em`, `text-wrap: balance`)
- Panel Heading: `1.125rem` (`18px`, `Fraunces`, 600)
- Card / Row Title: `0.9375rem` (`15px`, `Instrument Sans`, 600)
- Body Copy: `0.875rem` (`14px`, `Instrument Sans`, 400, line-height `1.5`)
- Quiet Metadata / Label: `0.75rem` (`12px`, `Instrument Sans`, 500)
- Numeric Data / IDs: `0.75rem`–`0.875rem` (`JetBrains Mono`, `tabular-nums`)

## 4. Elevation & Shape

- Single-elevation flat hierarchy using `1px solid var(--color-border)` hairlines instead of nested boxes or uniform drop shadows.
- Radius scale: `4px` (badges), `6px` (buttons, inputs), `10px` (panels, dialogs), `16px` (mobile bottom sheet top corners).
- Only floating overlays over the map (legend, mobile sheet, toast stack, modal dialog) use a restrained warm charcoal shadow (`0 8px 24px -6px rgba(30, 36, 36, 0.14)`).

## 5. Map Pin Differentiation (Shape + Color)

Never rely on color alone:
- **Supply pin**: Deep teal (`#0F5C5C`) filled circle with white `+` icon.
- **Need pin**: Marigold (`#C97E0A`) bold triangle outline on warm paper-white (`#FAF8F4`) fill with dark charcoal/marigold `!` mark.
- **Selected state**: Concentric dashed charcoal focus ring and slight scale lift (`1.12x`).
- **Draft location pin (Add pin mode)**: Dashed teal target ring with crosshair center.

## 6. Component Primitives & Reuse Rules

Always reuse shared primitives in `src/components/ui/` before creating new ones:
- `Button` — variants: `primary`, `secondary`, `ghost`, `danger`; built-in `loading` spinner + `disabled` state; `min-h-[40px]` desktop / `min-h-[44px]` touch.
- `Badge` — rectangular crisp semantic indicator pairing shape/icon + label for Task Status (`OPEN`, `CLAIMED`, `PICKED_UP`, `DELIVERED`) and Pin Type (`SUPPLY`, `NEED`). Do **not** wrap static dates, neighborhoods, or counts in pills; render those inline with `·` separators.
- `Panel` — single-elevation bordered surface with optional header slot.
- `Skeleton` — warm neutral pulse placeholder matching final row/panel geometry.
- `EmptyState` — concise explanation + optional action button.
- `ConfirmDialog` — accessible modal (`role="dialog"`, `aria-modal="true"`, Escape & backdrop dismiss, initial focus management).
- `Toast` — non-blocking top/bottom feedback stack with accessible `aria-live` region (`polite` for success/info, `assertive` for conflicts/errors).
- `ErrorBoundary` — *New primitive flagged*: catches unexpected render failures and offers a `Retry` reset button.

## 7. Accessibility & Motion

- Focus rings: `2px solid #0F5C5C` with `2px` offset (`focus-visible:outline-2`).
- Routine transitions settle within `150ms–200ms` using `cubic-bezier(0.16, 1, 0.3, 1)` on `transform` and `opacity` only.
- Respect `prefers-reduced-motion: reduce`.
- Long location names and addresses truncate with `min-w-0 truncate` in compact rows and wrap cleanly in detail views.
