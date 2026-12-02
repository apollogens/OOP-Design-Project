# Design system

The approved desktop references establish a warm cream canvas, deep red editorial italics, dense black display lettering, and realistic chrome and glass. Keep the deliberate asymmetry and generous whitespace. Use the latest explicit owner corrections first, then the approved screen references, then the implementation defaults below. Treat values taken from the brief as design anchors and spacing estimates as provisional until matched to a reference in the browser.

## Tokens

| Role        | Value and use                                                                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cream       | `#f3e8dd` for the base canvas                                                                                                                                          |
| Protest Red | `#b30808` for editorial titles, primary actions, and selected states                                                                                                   |
| Ink         | `#101010` for the wordmark, body copy, and controls                                                                                                                    |
| Chrome      | `#c4c1bc` for neutral material accents and restrained borders. Use imagery for the reflective material itself.                                                         |
| Page gutter | `clamp(20px, 5vw, 80px)` in the foundation                                                                                                                             |
| Spacing     | 8 px base with 16, 24, 32, 48, and 64 px steps. Use fluid sizing when the composition needs it.                                                                        |
| Borders     | 1 px rules for dividers and outlines. Reserve shaped frames for the reference compositions that use them.                                                              |
| Motion      | 200 ms for control feedback and 450 ms as a starting point for interface transitions. Measure the glass sequence in its own prototype. Honor `prefers-reduced-motion`. |

Use the red and ink tokens for legible text on cream and verify actual contrast over images, in every interaction state. Keep motion optional for access to product details.

## Typography

| Role               | Candidate                           | System fallback                             |
| ------------------ | ----------------------------------- | ------------------------------------------- |
| Editorial display  | Bodoni Moda Italic for Latin titles | Didot, Georgia, serif                       |
| Condensed display  | Oswald for dense uppercase headings | Arial Narrow, Arial, sans-serif             |
| Interface and body | Manrope for Latin and Cyrillic UI   | system-ui, sans-serif                       |
| Wordmark           | A standalone approved mark          | A temporary typeset mark for the foundation |

These are approximate visual matches. The foundation self-hosts the Fontsource variable packages and includes their SIL Open Font License notices. Preserve the existing mix of English navigation, product names, and Russian interface copy. Check Russian letters, ₽, punctuation, and the intended italic style on the screens that use them.

## Screen and component rules

- **Home.** Treat the hero as a single composition. Pair oversized red italics and condensed black lettering with the Fluid Vase, chrome tray, and the thin arched line from the reference.
- **Shop.** Pair product imagery with distinct ornamental glass plates. Keep the plate visuals, fracture artwork, and product images as independent layers. Provide a clear, keyboard-operable path to reveal details.
- **Collections.** Use the metallic tray frames with flat composition and strong typography. Preserve the reference product silhouettes and use the bowl as a provisional visual item.
- **About.** Preserve the split between the oversized red heading and Russian brand text, the fine accent rule, and the ornamental plate placement.
- **Cart.** Use the same three complete isolated products used elsewhere. Keep rows and checkout summary readable with clear quantity controls and removal buttons. Keep ornament limited to the approved cart composition. Exclude glass plates, image-card backgrounds, cracks, stars, slide counters, and decorative progress lines.
- **Navigation.** Anchor a compact dropdown to the burger button beside the cart. Use thin separators and restrained type. Expose open state, support Escape to close, and restore focus to the trigger. Keep ordinary links in the tab order.

## Open design decisions

- Confirm mobile layouts and spacing for the approved screens and dropdown.
- Confirm the wordmark master and production typefaces.
- Confirm the product detail, empty cart, checkout, and reveal-state layouts before building the full flow.
- Confirm the chrome bowl name and whether it is a purchasable product.
- Match relative scale, framing, and overlap against the approved desktop screenshots once reference files and product imagery are available together.
