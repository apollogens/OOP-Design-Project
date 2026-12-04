# OOP. — Engineering case study

**Creative Frontend Engineering / Interactive E-commerce**

## 1. Product and design problem

Build a portfolio storefront for a small collection of designer objects. The editorial compositions set expectations for typography, chrome, material detail, and intentional cropping. The central interaction needs to reveal a price without losing product identity or interrupting navigation. The shopping flow needs to feel coherent from discovery to confirmation while keeping the order simulation in the browser.

## 2. Technical constraints

The storefront needs to work at phone and desktop sizes and preserve essential catalog information during hydration or when JavaScript is unavailable. Product cutouts and decorative plates have separate roles. The cart uses the full silhouette, while Shop layers the product behind the plate. The acceptance process covers browser behavior and emulated mobile layouts on a workstation. Physical iPhone evaluation remains open.

## 3. Architecture decisions

The application uses the App Router with static editorial pages, statically generated detail pages, and server-rendered collection filtering on Shop. Stable IDs and typed prices live in one catalog. Collection links use `/shop?collection=...` and travel through native navigation. Invalid filter values fall back to the full catalog, and the empty concept collection explains its state. A client-wide catalog would put URL parsing and all content behind hydration. Keeping lookup on the server preserves direct links and browser history, while small client components handle the menu, reveal, and cart. The catalog is curated project data. [Shop](../src/app/shop/page.tsx) · [Catalog](../src/domain/products.ts) · [Architecture](ARCHITECTURE.md)

## 4. Interactive glass rendering

A pointer or touch point maps into the normalized coordinates of one plate. The sampled contour defines the clip and deterministic shard geometry. SVG and CSS render the impact and spread the cracks. During shattering, Canvas 2D rotates each fragment around three axes, offsets it in depth, projects it to screen space, and sorts the fragments before drawing. The renderer approximates texture placement with an affine transform on each clipped facet. Per-card state lets one plate finish while another is breaking, and cleanup cancels active frames when the page or filter changes.

CSS or SVG alone was a candidate for the effect, with simpler rendering and fewer textured moving pieces. Canvas adds the required textured fragments. A dedicated 3D engine would increase the scope of geometry, lighting, and runtime work. The chosen treatment approximates depth and material with a prepared texture, clipped facets, and authored motion. The renderer caps its backing store at DPR 2 and a 960 px edge. [Reveal state](../src/app/shop/glass-reveal.tsx) · [Projection and drawing](../src/app/shop/glass-motion.ts)

## 5. State management and persistence

The header, product actions, cart, and checkout need a common cart. Plain React context with a reducer would handle the mutations, with subscriptions and persistence managed separately. The chosen provider gives each app instance a Zustand store with selectors for individual product quantities, readiness, or the total count. Server rendering and the first client render start with the same initial cart state. The provider restores browser storage once after mount, and actions wait for readiness.

The stored envelope carries versioned product IDs and bounded integer quantities. Restoration discards invalid entries and prices always come from the catalog. Confirmation captures a validated summary and clears the cart before a second activation can consume it. The summary lives in component memory. Tabs restore on load and keep independent in-memory carts. Browser storage failures can leave a previously saved cart visible on a later reload. [Cart provider](../src/components/cart/cart-provider.tsx) · [Storage adapter](../src/components/cart/cart-store.ts) · [Checkout](../src/app/checkout/checkout-content.tsx)

## 6. Asset optimization

Sending canonical cutouts to every viewport made narrow Shop loads carry desktop-sized images. The chosen pipeline uses manifest-backed native `picture` sources and preprocessed alpha WebP derivatives. The narrow Shop selects smaller cutouts, while the verified glass textures retain their original resolution for the Canvas stage. Using one canonical image per item would simplify selection and transfer more bytes on small screens.

At 320 and 390 CSS px, DPR 2, local production Chrome with cache disabled measured 842,243 B before the smaller candidates and 729,056 B after them, a reduction of 113,187 B or about 13.4%. These Chrome 158 loopback transfers include request overhead. The desktop Shop sample measured 842,243 B. Visual inspection of chrome, transparent edges, and mobile silhouettes complements the byte totals. [Asset selection](../src/lib/assets.ts) · [Manifest](../assets/manifest.json) · [Measurement record](STATUS.md)

## 7. Accessibility and progressive enhancement

A custom interaction that required the plate animation would make access to prices depend on script and motion. The chosen native disclosure works without JavaScript. After hydration, keyboard activation and reduced motion take the immediate reveal path, and keyboard focus moves to the price. Basic product links remain native. Cart controls expose names and status, and order confirmation moves focus to the result heading. The evidence covers specific keyboard, reduced-motion, and no-script scenarios. A full assistive-technology audit and physical device evaluation are still open. [Shop disclosure](../src/app/shop/glass-reveal.tsx) · [Checkout focus](../src/app/checkout/checkout-content.tsx) · [Verification record](STATUS.md)

## 8. Testing strategy

The storefront needs repeatable checks for quantity bounds, stored-cart recovery, malformed filter values, and alternate input. Manual walkthroughs provide a separate check on layout and focus. Native Node tests check pure cart logic, the persistence boundary, and one-time confirmation. Playwright checks user journeys, asset loading, responsive profiles, and Chromium and WebKit behavior. An isolated negative control detected an incorrect product detail price.

The full local suite on the verified application tree passed 44 distinct regression scenarios across 109 runs and five visual scenarios using seven macOS baselines. The same application and test tree passed all 109 regression runs in the Ubuntu workflow. Native macOS Safari independently completed a demo order. Linux pixel baselines and physical iPhone checks remain open. [Verification record](STATUS.md) · [Published CI run](https://github.com/apollogens/OOP-Design-Project/actions/runs/47210219738)

## 9. Engineering trade-offs

The effect prioritizes responsive composition and independent interaction over optical simulation. The measured desktop 95th-percentile animation callback interval was 16.7 ms in one local Chrome sample of 159 intervals, with three overlapping breaks. That number describes callback timing on one workstation. Canvas stays scoped to Shop, and the browser cart supports the demonstration without order, inventory, or payment services. Catalog pricing and order totals have unit tests that run independently of the renderer. [Graphics and commerce boundaries](ARCHITECTURE.md) · [Local measurements](STATUS.md)

## 10. Owner contribution and AI assistance

The owner developed the concept and art direction, provided references, defined requirements, drove technical decisions about product silhouettes, platform scope, and demo commerce, and reviewed visual and functional iterations. AI agents assisted with implementing the storefront, generating and processing assets, writing and running tests, documenting results, and auditing release readiness.

## English portfolio summary

OOP. is a responsive storefront concept for designer interior objects. I led the concept, art direction, requirements, and review of a storefront with independent SVG and Canvas 2D glass reveals, a typed catalog, and a browser-persisted demo cart. AI agents assisted with implementation, imagery, and automated verification, including the Chromium and WebKit regression suite.

## Русское описание для резюме

OOP. — портфолио-проект адаптивной витрины интерьерных объектов. Я разработал концепцию и визуальное направление, сформулировал требования и проверял дизайн и пользовательские сценарии. AI-агенты помогли реализовать независимые эффекты разбития стекла на SVG и Canvas 2D, типизированный каталог и демонстрационную корзину, а также подготовить кросс-браузерные проверки.
