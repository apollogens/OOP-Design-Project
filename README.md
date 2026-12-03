# OOP. — Objects of Protest

_Objects that refuse to behave._

An experimental e-commerce concept for designer interior objects, combining editorial art direction, interactive glass-breaking effects, and modern frontend engineering.

## What works today

- Home, Collections, and About present the brand and its objects.
- Shop lets visitors break individual glass plates to reveal prices. Keyboard and no-script users can open the same price disclosures.
- The typed catalog powers collection filters and individual product pages.
- A browser-persisted cart supports quantity changes, removals, and totals. Demo checkout confirms the order locally and clears the cart.

## Stack and requirements

Next.js 16 App Router, React 19, strict TypeScript 6, CSS Modules, and Zustand 5. The glass effect uses SVG, CSS, and Canvas 2D. Browser regression tests run with Playwright.

Use Node.js 26.14.0 from `.nvmrc` and npm 11.21.3. Local development requires no environment variables or private assets.

## Start locally

```sh
npm ci --ignore-scripts
NEXT_TELEMETRY_DISABLED=1 npm run dev
```

Open [the storefront](http://127.0.0.1:3000). After a production build, `NEXT_TELEMETRY_DISABLED=1 npm start` serves it on the same loopback address.

## Verify

```sh
NEXT_TELEMETRY_DISABLED=1 npm run verify
```

This checks formatting, lint, types, unit tests, and public assets, then builds the production app. Run the browser regression suite with Google Chrome installed and the project’s matching Playwright WebKit browser:

```sh
PLAYWRIGHT_BROWSERS_PATH=.local/playwright-browsers npm exec --no -- playwright install webkit
OOP_TEST_SERVER=production npm run test:regression
```

## Status

The storefront, cart, and simulated checkout are implemented. The project is in local development ahead of final visual refinement.

AI assisted with implementation, imagery, and testing under owner-directed art direction and review.
