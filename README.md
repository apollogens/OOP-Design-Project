# OOP. — Objects of Protest

**Objects that refuse to behave.**

OOP. is a creative frontend engineering portfolio project presented as a conceptual interior-design storefront. Oversized editorial type meets isolated chrome product imagery, ornamental glass, and a browser-only demo cart.

![Objects of Protest homepage with a chrome vase and red anthurium](public/social-preview.jpg)

- **Shop** presents three independent glass plates. A pointer impact animates SVG cracks and projected Canvas 2D shards. The native disclosure keeps prices accessible by keyboard and without JavaScript.
- **Collections and product pages** use the typed catalog for filtering, direct product links, and demonstration prices. Home and About carry the editorial compositions.
- **Cart and checkout** exercise quantity changes, totals, controlled Zustand hydration, versioned browser persistence, and one-time local confirmation. Checkout uses the cart contents only.

The stack is Next.js 16 App Router, React 19, strict TypeScript 6, CSS Modules, Zustand 5, and Playwright. Server Components deliver the catalog and editorial pages. Route-local interactive leaves handle the reveal, and the shared store handles commerce. Responsive alpha WebPs and locally bundled fonts complement native HTML, visible keyboard focus and reduced-motion behavior.

## Run locally

Use Node.js 26.14.0 from `.nvmrc` and npm 11.21.3. No environment variables or private master assets are required.

```sh
npm ci --ignore-scripts
NEXT_TELEMETRY_DISABLED=1 npm run dev
```

Open [the local storefront](http://127.0.0.1:3000). To serve a production build, run the verification command below, then `NEXT_TELEMETRY_DISABLED=1 npm start`. Both servers bind to loopback.

## Verify

```sh
NEXT_TELEMETRY_DISABLED=1 npm run verify
PLAYWRIGHT_BROWSERS_PATH=.local/playwright-browsers npm exec --no -- playwright install webkit
OOP_TEST_SERVER=production npm run test:regression
```

The first command runs formatting, ESLint, TypeScript, unit tests, asset validation, and the production build. Locally the Chromium projects use installed Google Chrome and the WebKit project uses Playwright's matching browser. The runner starts its own server on port 3100. For the reviewed macOS ARM64 Chrome snapshots, run `OOP_TEST_SERVER=production npm run test:visual` after building. The GitHub workflow prepares the Linux browser matrix and retains reports on failure. [Verification status and browser setup](docs/STATUS.md)

## Project details

- [Application and graphics architecture](docs/ARCHITECTURE.md)
- [Design decisions and owner references](docs/DESIGN.md)
- [Portfolio case study and contribution](docs/PORTFOLIO.md)
- [Release and hosting plan](docs/DEPLOYMENT.md)
- [Asset manifest](assets/manifest.json) and [source, asset and font notices](docs/NOTICES.md)

The project uses AI-assisted implementation, imagery and testing under owner-directed art direction, requirements and reviews. Commerce is a demonstration. Physical iPhone acceptance, public hosting and Linux pixel baselines are tracked in the verification status.
