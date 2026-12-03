# OOP. — Objects of Protest

**Creative Frontend Engineering / Interactive E-commerce**

OOP. turns an editorial concept for interior objects into a responsive storefront. The design pairs oversized typography with isolated product imagery, chrome fixtures and individual ornamental glass plates. Native text, links and controls follow the composition and remain available to assistive technology.

## Engineering decisions

- **Rendering.** Pointer coordinates map into each plate's normalized coordinate space. The sampled plate outline shapes the clipping path and the deterministic crack and shard geometry. SVG and CSS render the initial impact and cracks. Canvas 2D clips the plate texture to projected shard outlines and places the bitmap with an affine transform, updating rotation, displacement and transparency per frame. Each card owns its reveal state. Native disclosure gives keyboard, reduced-motion and no-script users an immediate price path.
- **Architecture.** Server Components use one typed catalog for stable IDs, query filtering, detail routes and authoritative demo prices. Small client components own browser interaction. Canvas code lives with Shop, and the editorial routes render the product artwork and content independently. The 2D renderer and a browser-only checkout meet the brief without a graphics engine or a backend.
- **Commerce.** Pure functions calculate totals in minor units. Zustand provides a store per app instance with narrow selectors and browser persistence. Controlled, one-time hydration validates the stored version, catalog IDs and quantities. Demo confirmation snapshots the order summary and clears the cart once.
- **Asset performance.** Alpha WebPs separate objects from materials. Explicit responsive candidates preserve silhouettes while reducing image weight on smaller layouts. Phase 07 cold-loopback Chrome 158 measurements at 320 and 390 CSS px, DPR 2, recorded Shop image transfers dropping from 842,243 B to 729,056 B. Transfer evidence is laboratory data. [Verification status](STATUS.md)
- **Quality.** Unit tests exercise pricing, storage and confirmation decisions. Browser tests cover route, keyboard, hydration, responsive, reduced-motion and regression paths, while reviewed macOS Chrome snapshots cover the main composed views. An earlier isolated substitution showed that the browser test detected an incorrect product detail price. [Verification status](STATUS.md)

## Contribution

The owner created the concept and art direction, supplied visual references, selected and approved project requirements, directed decisions such as full product silhouettes and a demo-only checkout, and reviewed visual and functional iterations. Agents assisted with code, image generation and processing, verification, documentation, and release audits. The catalog and checkout are a portfolio demonstration.

## English portfolio summary

OOP. is an interactive storefront concept for design objects with character. It combines responsive editorial layouts with per-product glass reveals in Canvas 2D and SVG, a typed catalog, and an accessible browser-persisted demo cart. I led the concept, art direction, requirements and reviews and used AI agents to assist implementation and cross-browser verification.

## Русское описание для резюме или интервью

OOP. — портфолио-проект интерактивной витрины интерьерных объектов. Я разработал концепцию и визуальное направление, сформулировал требования и проверял дизайн и пользовательские сценарии. AI-агенты помогли реализовать адаптивные страницы, независимые эффекты разбития стекла на Canvas 2D и SVG, демонстрационную корзину и кросс-браузерные проверки.
