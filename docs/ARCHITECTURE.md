# Architecture

The foundation uses Next.js App Router, React, strict TypeScript, CSS Modules, and shared CSS custom properties. Add modules as their features are implemented. The storefront can exercise catalog and cart logic with typed local data and a demonstration checkout before any backend or integrations are justified.

## Application boundaries

| Area                 | Responsibility                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes and layout    | Compose pages, metadata, accessible heading structure, and shared navigation. Render static content through Server Components.                                      |
| Shared UI and styles | Hold design tokens and reusable interface controls after real reuse appears. Use CSS Modules for component styles.                                                  |
| Product data         | Own stable IDs, names, categories, prices, and references to the canonical product imagery. Keep display currency formatting at the interface boundary.             |
| Commerce             | Own cart operations and pricing as pure functions over typed data. Scope browser persistence and event handling to Client Components.                               |
| Interactive graphics | Load the reveal renderer as a client enhancement. Receive product identity and reveal state as inputs, with business operations handled by the surrounding HTML UI. |

Place browser-only code at the leaves of the component tree. Keep static product content and metadata available during initial rendering. [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)

The shared header is rendered in the root layout. The menu disclosure owns its open state and input listeners. Home, Collections, and About are statically generated Server Component routes. Their images use native picture selection from the asset manifest. The Home vase retains high fetch priority. PNG masters remain outside the public directory.

## Collections and catalog URLs

The collection registry owns stable slugs, editorial names, descriptions, and visual asset IDs. Each product references a typed collection slug. Prices and descriptions remain in the product catalog, and the Decor Essentials bowl is an editorial asset. No product references that collection.

`/shop` resolves the collection query on the server. An exact known value selects that collection. Absent, empty, unknown, and repeated values render the full catalog. Native links support direct access, browser history, and navigation without JavaScript. A collection-specific catalog key remounts the reveal leaves when the selection changes. The existing effect cleanup cancels active timers, listeners, and Canvas frames.

Collections and About use route-local CSS and responsive WebPs from the verified masters. Their client JavaScript comes from the shared layout and framework. The glass renderer is part of the Shop route bundle.

## Glass reveal

The server-rendered Shop and each statically generated `/shop/[slug]` page share one typed catalog. Product IDs also serve as slugs and canonical image references. Demonstration prices are integers in minor units with an explicit RUB currency. The shared formatter is used at the presentation boundary. Detail routes are generated from the same three IDs.

Each card mounts the same local `GlassReveal` client leaf with the appropriate plate bitmap, alpha contour, ray pattern, impact radius, and rotation. Product imagery and links are server-rendered slots. The renderer maps the pointer into the plate coordinate space, clips SVG cracks to the plate contour, and splits the sampled outline into deterministic shards. A transient Canvas 2D layer projects each shard through an independent three-axis rotation, depth offset, and gravity-driven trajectory. The renderer paints the graded plate bitmap on each projected facet with an affine texture approximation and a light-dependent bevel. Edge fading keeps moving fragments clear of adjacent controls.

| Approach                                                       | Visual and asset requirements                                                                                                             | Runtime and maintenance                                                                                                                                                         |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CSS or SVG with an optional GSAP timeline                      | Crisp authored masks and cracks with art-directed fragments. Use composited glass assets to approximate transparency and lighting.        | Small rendering surface, direct HTML integration, and predictable sequencing. Check SVG masking and transformed edges in Safari.                                                |
| Canvas 2D with an optional GSAP timeline                       | Raster compositing supports fine crack textures and many moving pieces. Requires explicit sizing for the viewport and device pixel ratio. | Keeps the animated layer separate from layout. Measure drawing cost, memory, and scaling artifacts on mobile and retain HTML controls and semantics.                            |
| WebGL with Three.js or React Three Fiber, with optional Rapier | Allows view-dependent reflections and transmission. Needs environment lighting, glass geometry, and prepared fragments.                   | Introduces scene, bundle, and GPU costs. Verify device and Safari behavior, context loss, disposal, and the fallback. Add physics only if it improves the measured interaction. |

The client leaf models locked, focused, impact, cracking, shattering, revealed, and fallback. A native `details` disclosure opens and closes with focus retained on the summary when scripts are unavailable. Pointer and touch start a roughly 1.24-second sequence with a synchronous activation guard per card. Each card owns its timers and listeners, and one disclosure can finish while another is breaking. With JavaScript, Enter and Space reveal the price immediately and move focus to it. The next link in the tab order opens that product. Reduced motion, unsupported clipping, a failed plate load, and a hidden tab during playback take the immediate path. A missing Canvas context opens the native disclosure. Timers, animation frames, and listeners are disposed on interruption or unmount. Geometry and animation do not change product or pricing data. [HTML disclosure specification](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element), [W3C guidance on motion from interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

SVG and CSS handle crack growth and the static composition, where the outline mask and timed strokes describe the effect directly. The existing Canvas renderer is scoped to shattering, where one surface depth-sorts and textures the independently rotating fragments. Its backing store is bounded by the card width, a device-pixel ratio of two, and a 960-pixel edge. The static phase uses a warm alpha grade derived from the existing plate masters, with CSS highlights and shadows. The production loopback measurement recorded a 16.7 ms p95 animation callback interval through three overlapping breaks. Optical refraction and rigid-body collisions remain outside the simulation.

## Cart state and checkout

| Option                          | Fit                                                                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| React Context with `useReducer` | Keeps dependencies flat. Granular subscriptions and persistence lifecycle would need custom code or additional contexts.          |
| Zustand                         | Selected for small selector subscriptions, an independently testable vanilla factory, and controlled persistence.                 |
| Redux Toolkit                   | Provides conventions for larger interacting domains and asynchronous workflows. The storefront has one small shared state domain. |

The root layout passes its server-rendered children through a stable client provider. The provider creates one store per layout instance and restores it once on mount. Server Components render the catalog and responsive image descriptors independently of the store. Small client subscribers read readiness, unit count, product quantity, or the immutable item list. Mutations look up the latest state at activation time. Shop supplies the add action as a slot after glass reveal, and the renderer retains independent state for each plate. [Zustand with Next.js](https://zustand.docs.pmnd.rs/learn/guides/nextjs)

Cart accepts whole quantities from 1 to 99 per product. Adding again increments the same row and preserves insertion order. Attempts that would exceed 99 are rejected in full. Decrement stops at one and removal is explicit. Subtotal and total sum catalog price times quantity in RUB minor units. The demonstration has no delivery, tax, availability, or discount calculation.

The `oop.cart` storage envelope contains version `1` and an `items` array of product IDs and quantities. A synchronous adapter validates the envelope, discards foreign fields and invalid or obsolete entries, and keeps the first valid occurrence of each ID. Invalid JSON, invalid envelopes, and unsupported versions recover to empty. All prices are looked up in the current catalog. Initialization never rewrites storage. The next valid mutation writes a normalized envelope. If reading fails, the session uses memory and preserves the unread value. If writing fails, the in-memory edit survives and the next valid mutation can retry. Tabs restore on load and keep independent in-memory carts. A successful write replaces the saved cart for future loads. [Zustand persistence](https://zustand.docs.pmnd.rs/reference/middlewares/persist.html)

Checkout reads the same live cart. Confirmation synchronously captures a validated summary and clears the cart before a second activation can consume it. The confirmation view keeps the summary in component memory. A fresh request or reload reads the current cart and starts a fresh checkout. History navigation to an empty checkout presents the empty state. After a storage failure, the confirmation explains that the previously saved cart may reappear on reload. Confirmation runs entirely inside the browser with the current cart data. With JavaScript disabled, the catalog and native glass disclosure remain usable and commerce routes explain the script requirement.

## Verification strategy

- Verify lint, strict type checking, and production build through the project scripts.
- In a browser smoke test, check startup and hydration, asset requests, responsive layout, and keyboard focus.
- Run Node's native TypeScript tests for commerce invariants, isolated stores, storage recovery, and confirmation. Node 26 loads the production TypeScript modules directly. Vitest would add a dependency and a transform layer to tests that exercise pure functions and injected storage.
- Playwright exercises Chromium layouts, WebKit compatibility, navigation, and the reveal. Reviewed stable screenshots use a fixed desktop browser configuration. Native motion frames and profiling captures stay in private QA.

## Local test and asset tooling

The Playwright extension discovers the root configuration through the VS Code Testing view. Choose the `chromium` project for routine debugging, then `webkit` and the viewport projects for cross-browser checks. Select a test to run or debug it. The HTML report and traces stay under the ignored `.local/playwright/` directory. Run the extension's global teardown before switching to a terminal run if it still owns port 3100. [Playwright for VS Code](https://playwright.dev/docs/getting-started-vscode)

Asset preparation is separate from build and verification. Place a reviewed PNG under the ignored `.local/masters/` directory with its manifest ID. `npm run assets:prepare -- about-plate 480` makes a candidate in `.local/derivatives/`. Check transparency and edges on cream and near-black before replacing an optimized asset and recording its dimensions and fingerprint in the manifest. The normal verification command checks committed files without reading the masters.
