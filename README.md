# OOP. — Objects of Protest

Objects that refuse to behave.

An experimental interior-design storefront and frontend engineering portfolio. The current foundation renders the brand typography and three canonical product images on a single responsive page.

## Local development

Use the Node.js version in `.nvmrc` and npm `11.21.3`. From the project root:

```sh
npm ci --ignore-scripts
NEXT_TELEMETRY_DISABLED=1 npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). All project server commands bind to loopback. For a production smoke test, run `NEXT_TELEMETRY_DISABLED=1 npm run build` and then `NEXT_TELEMETRY_DISABLED=1 npm start`.

## Verification

```sh
NEXT_TELEMETRY_DISABLED=1 npm run verify
npm audit
```

The verification command runs formatting, ESLint, TypeScript, public asset checks, and the production build. See [Phase status](docs/STATUS.md) for the recorded browser checks and remaining work.

## Product assets

[The asset manifest](assets/manifest.json) records dimensions, provenance, fingerprints, and publication status. The three primary images use alpha WebP at a maximum of 960 px on the long edge.

Keep masters under the ignored `.local/masters/` directory. From a reviewed PNG master named `<asset-id>.png`, run `npm run assets:prepare -- <asset-id>`. The command writes a candidate to `.local/derivatives/` and prints its metadata. Inspect it on cream and near-black before copying the derivative into the public asset tree and updating the manifest. Preparation fails if the destination candidate exists.

The locally bundled typefaces are Bodoni Moda, Manrope, and Oswald. Their SIL Open Font License notices ship in [public/font-licenses](public/font-licenses).

## Documentation

- [Project conventions](AGENTS.md)
- [Design and reference decisions](docs/DESIGN.md)
- [Application and graphics architecture](docs/ARCHITECTURE.md)
- [Engineering portfolio evidence](docs/PORTFOLIO.md)
