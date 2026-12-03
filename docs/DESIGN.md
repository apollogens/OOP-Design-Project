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

| Role               | Candidate                           | System fallback                      |
| ------------------ | ----------------------------------- | ------------------------------------ |
| Editorial display  | Bodoni Moda Italic for Latin titles | Didot, Georgia, serif                |
| Condensed display  | Oswald for dense uppercase headings | Arial Narrow, Arial, sans-serif      |
| Interface and body | Manrope for Latin and Cyrillic UI   | system-ui, sans-serif                |
| Wordmark           | Inline vector reconstruction        | Owner-supplied master when available |

These are approximate visual matches. The foundation self-hosts the Fontsource variable packages and includes their SIL Open Font License notices. The Phase 08 storefront uses English navigation and copy. Ruble prices retain the existing approved formatting. Check ₽, punctuation, and true Bodoni Moda italic where the composition uses it.

## Screen and component rules

- **Home.** Treat the hero as a single composition. Pair oversized red italics and condensed black lettering with the Fluid Vase, chrome tray, and the thin arched line from the reference.
- **Shop.** Pair product imagery with distinct ornamental glass plates. Keep the plate visuals, fracture artwork, and product images as independent layers. Provide a clear, keyboard-operable path to reveal details.
- **Collections.** Use the metallic tray frames with flat composition and strong typography. Preserve the reference product silhouettes and use the bowl as a provisional visual item.
- **About.** Preserve the split between the oversized red heading with its nearby brand line, the broad right-hand copy, red rules, and the cropped lower-left plate.
- **Cart.** Use the same three complete isolated products used elsewhere. Keep rows and checkout summary readable with clear quantity controls and removal buttons. Keep ornament limited to the approved cart composition. Exclude glass plates, image-card backgrounds, cracks, stars, slide counters, and decorative progress lines.
- **Navigation.** Anchor a compact dropdown to the burger button beside the cart. Use thin separators and restrained type. Expose open state, support Escape to close, and restore focus to the trigger. Keep ordinary links in the tab order.

## Home implementation

- Phase 02.1 was reviewed at the original 1332 × 750 ratio. Bodoni Moda uses its optical size axis, a slight additional italic angle, and a taller line. Condensed Oswald preserves the overlap with the descending editorial letter. Both remain approximate typeface matches.
- The Home-only Fluid Vase derivative narrows the chrome body and broadens the flower through a continuous horizontal remap of the verified master. The canonical product image remains available for commerce views. The chrome folds, petals, and reflected lighting still differ from the reference.
- The separate tray is reflected, rotated, and sheared. Its front rim sits to the right of the CTA and its right edge is cropped by the viewport. A small warm contact shadow anchors the vase. Broad, low-contrast cream lighting gives the hero depth.
- At 800 px and below, the text and CTA lead the composition and the product is staged below them. Centered navigation links move into the compact disclosure at 736 px. This is an inferred adaptation awaiting owner review.
- The red arch and sparkle are retained from the reference. The carousel indicator is omitted for the single composition. Motion is limited to a short translation of the opening copy, CTA feedback, and menu transitions, with reduced-motion support.

## Shop and product details

The catalog follows the original three-product composition. Dome Lamp sits behind the scalloped plate, Arc Candleholder behind the central ornate plate, and Fluid Vase behind the tilted oval plate. The large red heading, stacked caption, orbit, glass prompt, and warm reflections carry through from the reference. All viewport sizes retain the three-position row and shared bottom line. At narrow widths the titles and plates scale together, with compact glass icons and a shared touch instruction.

The plate assets preserve the original ornamentation with reduced diffuse opacity, warm bevel highlights, and directional reflections. The impact flashes at the contact point, uneven cracks run toward the rim, and the separated glass keeps its pattern while turning in perspective and falling. The gallery reserves space for the names, links, and prices throughout the effect. Keyboard activation and reduced motion open the disclosure immediately. With scripts unavailable, the selected plate becomes a visible “Hide price” control that keeps keyboard focus and can close the price again. The shared mobile instruction is hidden once all prices are visible.

The product detail layout is provisional. It pairs the existing product cutout with a large editorial heading, category, short visual description, explicitly marked demo price, and a return link. Product copy describes the objects shown in the approved assets. The Add to cart control follows the price on details and follows the product link after the Shop reveal. A compact status shows the product quantity after an addition.

## Cart and demonstration checkout

- The desktop Cart follows the owner's 1332 × 750 reference. The red editorial heading, three-column product entries with controls, fine rules, and the red Order arch use existing typography and color tokens. Each actual cart line uses the full standalone WebP silhouette. The chrome, lettering, and product shapes reflect the current assets and fonts.
- The summary uses English labels and the reference's red total. The checkout action identifies the demo, and automatic persistence can show a saved indicator. At tablet and phone widths, the summary follows the list and the row puts quantity controls beneath the product name. Entry prices remain readable at high quantities.
- Empty, loading, recovered, and unavailable-storage states describe the current situation. The native no-script message is visible without an enhanced cart. Checkout and its confirmation pair the editorial heading with a readable order summary. On narrow screens the review summary precedes the final action.

## Collections and About

- Collections follows the 1332 × 750 reference with the oversized italic title, three-line supporting copy, red rule and orbit, and a single row of three metallic frames. HTML headings, numbers, category lists, and arrows sit over separately composited frame and object images. The lamp and bowl extend under the right rim. The chrome highlights and product silhouettes reflect the standalone assets and differ from the original render.
- Collections uses a two-plus-one arrangement at tablet sizes and stacked frames on phones. Source order stays Fluid Forms, Light Objects, then Decor Essentials. Hover adds a small displacement to the arrow and artwork. Keyboard users get a visible focus outline, and motion follows the reduced-motion preference.
- Filtered Shop views center one or two products under the collection title and links. Decor Essentials explains its concept status. Unfiltered Shop keeps its three-across layout at every supported width.
- About uses the 1331 × 751 original supplied in Phase 08. The red italic heading and English brand line sit left of a wide text column with a Bodoni Moda italic secondary paragraph. A vertical red rule and short horizontal rule frame the copy. The existing chrome and glazed ceramic plate enters from the lower left and clips at the page edges. Narrow viewports stack the headings and copy above the corner crop. The standalone plate, bundled fonts, English line lengths, and shared header account for differences from the reference.

## Open design decisions

Phase 06.1 reviewed desktop and mobile layouts in Chromium and Playwright WebKit, and exercised the desktop purchase flow in native macOS Safari. The 320 px Shop preserves the three-card row. The longest product name wraps under its plate, and quantity, price, removal, and checkout actions fit below the smaller Cart cutouts. The fallback header exposes the three main links at narrow widths with scripting disabled. The original Cart reference uses a different type treatment and product reflections. The demo summary shows product totals and the local save status.

- Confirm mobile layouts and spacing for the approved screens and dropdown.
- Confirm the wordmark master and production typefaces.
- Review the provisional Shop add control, empty cart, checkout, and narrow-screen Cart adaptation.
- Confirm the chrome bowl name and whether it is a purchasable product.
- Confirm production product imagery against the approved desktop references, particularly the vase's chrome folds and anthurium silhouette.
