# OOP. — Objects of Protest

**Creative Frontend Engineering / Interactive E-commerce**

_Objects that refuse to behave._

![Next.js 16](https://img.shields.io/badge/Next.js-16-171717?logo=nextdotjs)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
[![Verify storefront](https://github.com/apollogens/OOP-Design-Project/actions/workflows/verify.yml/badge.svg?branch=main&event=push)](https://github.com/apollogens/OOP-Design-Project/actions/workflows/verify.yml)

OOP. is a frontend engineering portfolio project built around a conceptual store for designer interior objects. Editorial typography, isolated objects, and ornamental glass carry through a responsive catalog and a browser-only shopping flow. The checkout simulates an order using the items in the cart.

![OOP. homepage with red editorial typography, a chrome vase, and a red anthurium](docs/media/home.webp)

## Break the glass

Three ornamental plates conceal three products. A pointer or touch impact draws cracks from the point of contact, breaks the glass into projected shards, and reveals the product and its price. Each plate responds independently. Keyboard users and visitors with reduced motion enabled can reveal prices immediately. The native disclosure also works without JavaScript.

<details>
<summary>Watch one glass reveal</summary>

![The middle plate cracks and breaks away to reveal the Arc Candleholder and its price](docs/media/glass-reveal.gif)

</details>

## Storefront gallery

| Shop before reveal                                                                      | Shop after reveal                                                                                     |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| ![Shop with three products behind individual glass plates](docs/media/shop-locked.webp) | ![The three products revealed with prices and add-to-cart controls](docs/media/shop-revealed.webp)    |
| **Collections**                                                                         | **About**                                                                                             |
| ![Three editorial collection panels framed in chrome](docs/media/collections.webp)      | ![About with red italic typography, brand copy and a cropped ornamental plate](docs/media/about.webp) |

| Cart on desktop                                                                                                       | Cart on mobile                                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| <img src="docs/media/cart.webp" width="650" alt="Desktop cart with three product silhouettes, quantities and totals"> | <img src="docs/media/mobile.webp" width="200" alt="Mobile cart with stacked product rows and totals"> |

The gallery uses full-page browser captures. Desktop views use a 1331 × 751 CSS px viewport at DPR 1. The mobile cart uses a 390 × 844 CSS px viewport at DPR 2 and includes content below the fold. [Capture details](docs/media/manifest.json)

## Engineering highlights

The stack is Next.js 16 App Router, React 19, strict TypeScript 6, CSS Modules, Zustand 5, and Playwright 1.65.

- **Glass rendering.** SVG and CSS animate the cracks inside each plate's outline. Canvas 2D clips the plate texture to each fragment, projects rotation and depth into screen space, and draws the depth-sorted shards. Animation state and cleanup stay local to the individual product.
- **Routing and content.** The App Router renders editorial pages and prices from a typed catalog. Collection links set a URL parameter, and Shop applies the filter on the server. Product pages use the same catalog IDs and prices.
- **Cart and checkout.** A Zustand store restores a versioned `localStorage` payload after mount. The storage boundary checks catalog IDs and quantity bounds. Prices are calculated from catalog values in integer minor units. Demo confirmation holds an order summary in the browser and clears the cart.
- **Assets and loading.** Manifest-backed `picture` sources select responsive alpha WebPs. Product silhouettes and materials are separate layers. The glass renderer is scoped to Shop.
- **Interaction and verification.** Native links and disclosure keep the catalog accessible without scripts. Keyboard activation, reduced motion, focus transitions, and storage recovery are covered by existing Playwright regressions. Desktop pixel snapshots are reviewed on macOS.

## Architecture

```mermaid
flowchart TD
    app["Next.js routes and layout"]
    catalog["Typed product and collection catalog"]
    header["Shared UI and site header"]
    glass["Shop: per-product GlassReveal"]
    provider["CartProvider"]
    store["Zustand cart store"]
    storage["Browser localStorage"]
    checkout["Demo checkout"]

    app --> header
    app --> catalog
    app --> glass
    app --> provider
    app --> checkout
    header --> provider
    checkout --> provider
    provider --> store
    store --> catalog
    store <--> storage
```

[Architecture details](docs/ARCHITECTURE.md) · [Engineering case study](docs/PORTFOLIO.md)

## Quality and performance

| Evidence            | Result                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Unit tests          | 10 tests covering price calculation, cart mutations, and persistence                                                  |
| Local browser suite | 44 unique regression scenarios across 109 runs, plus 5 macOS visual scenarios using 7 baselines. All 114 runs passed. |
| GitHub Actions      | Ubuntu CI passed formatting, lint, types, unit tests, build, and all 109 Chromium and WebKit regression runs          |
| Native Safari       | On macOS Safari 26.6, a demo order was completed and the cart stayed empty after reload                               |

The local full suite covered the application and test tree at `4d07935`. The [successful GitHub Actions run](https://github.com/apollogens/OOP-Design-Project/actions/runs/47210219738) covered `e0ab7a2`, which has the same application and test tree. Pixel comparisons use the existing macOS baselines. [Verification record](docs/STATUS.md)

In a cold local Chrome measurement at 320 and 390 CSS px, DPR 2, responsive product derivatives reduced Shop image transfer from 842,243 B to 729,056 B, about **13.4%**. The production build ran on loopback with the cache disabled.

## Getting started

Use Node.js 26.14.0 from `.nvmrc` and npm 11.21.3.

```sh
npm ci --ignore-scripts
NEXT_TELEMETRY_DISABLED=1 npm run dev
```

Open [the local storefront](http://127.0.0.1:3000). The verification script runs the source checks and builds the production app. With Google Chrome available, install the matching Playwright WebKit and run the production matrix:

```sh
NEXT_TELEMETRY_DISABLED=1 npm run verify
PLAYWRIGHT_BROWSERS_PATH=.local/playwright-browsers npm exec --no -- playwright install webkit
OOP_TEST_SERVER=production npm run test:regression
```

## Contribution

The owner created the concept and art direction, supplied references and requirements, and directed decisions including full product silhouettes and demo-only checkout. The owner managed iterations and reviewed the visual and functional results. AI agents assisted with implementation, image generation and processing, testing, and release audits.

## Known limitations

- Physical iPhone testing and Linux visual baselines are pending. Owner visual acceptance of About, mobile commerce, and this portfolio selection is open. [Verification record](docs/STATUS.md)
- The source repository is public. Hosted preview and production deployment are pending. [Deployment plan](docs/DEPLOYMENT.md)
- Source licensing remains an owner decision. Asset provenance and distribution decisions are tracked separately. [Source and asset notices](docs/NOTICES.md)
