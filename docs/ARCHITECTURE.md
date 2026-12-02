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

## Glass reveal

Prototype a layered 2.5D treatment on one Shop product first. Use a static plate and product image, a crack mask, and pre-cut fragments. Compare a lightweight CSS or SVG implementation with Canvas on the same assets. Add an animation library if coordinating the timeline justifies it. Measure the result before committing to a renderer for all products.

| Approach                                                       | Visual and asset requirements                                                                                                             | Runtime and maintenance                                                                                                                                                         |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CSS or SVG with an optional GSAP timeline                      | Crisp authored masks and cracks with art-directed fragments. Use composited glass assets to approximate transparency and lighting.        | Small rendering surface, direct HTML integration, and predictable sequencing. Check SVG masking and transformed edges in Safari.                                                |
| Canvas 2D with an optional GSAP timeline                       | Raster compositing supports fine crack textures and many moving pieces. Requires explicit sizing for the viewport and device pixel ratio. | Keeps the animated layer separate from layout. Measure drawing cost, memory, and scaling artifacts on mobile and retain HTML controls and semantics.                            |
| WebGL with Three.js or React Three Fiber, with optional Rapier | Allows view-dependent reflections and transmission. Needs environment lighting, glass geometry, and prepared fragments.                   | Introduces scene, bundle, and GPU costs. Verify device and Safari behavior, context loss, disposal, and the fallback. Add physics only if it improves the measured interaction. |

Model the interaction as locked, focused, impact, cracking, shattering, revealed, and fallback. Focus is a cue and activation works with pointer, touch, Enter, and Space through a native button. Let users reveal the product and price immediately through the static path. Use that result when reduced motion is requested or the graphics renderer fails. Keep sound optional and preserve product browsing and purchase actions independently of the effect. [W3C guidance on motion from interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

When comparing prototypes, capture the same action on desktop Chrome, desktop Safari, and a representative mobile device. Compare the visual match and interaction response, transferred JavaScript and asset bytes, frame stability, keyboard operation, and reduced-motion behavior. Record the test device and browser versions with the results.

## Verification strategy

- Verify lint, strict type checking, and production build through the project scripts.
- In a browser smoke test, check startup and hydration, asset requests, responsive layout, and keyboard focus.
- Test commerce behavior with fixtures when cart operations exist, including quantity changes, totals, and persisted data recovery.
- Add browser automation when the reveal or cart interaction benefits from repeatable regression checks. Capture visual baselines only after the relevant route and reference are approved.
