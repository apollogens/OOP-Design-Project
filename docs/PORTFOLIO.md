# Portfolio evidence

OOP. is a frontend engineering case study built around the owner's editorial storefront direction. The owner supplied the product concept, desktop references, and corrections for the navigation and cart. Codex implemented the initial application structure, documented the design decisions, generated isolated image candidates, and verified the foundation locally.

| Decision                 | Evidence                                                                                                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Static first             | The App Router renders the initial route through Server Components. Product identity and imagery are available in the initial document.                                             |
| Reusable product imagery | Each primary product has one canonical transparent derivative referenced by ID. The asset manifest records provenance, fingerprints, and public eligibility.                        |
| Predictable installation | Direct dependencies are pinned and transitive versions are locked. The npm configuration disables installation scripts.                                                             |
| Design-to-code fidelity  | The foundation exercises the owner-defined cream, red, and ink palette and the contrast between editorial italics and condensed display lettering. Font matches remain approximate. |
| Traceable verification   | Formatting, lint, type checking, build, and asset validation are executable locally. Browser results are recorded in [Phase status](STATUS.md).                                     |

Future evidence should include responsive reference comparisons, accessible reveal and cart interactions, and measured browser performance. The graphics options in [Architecture](ARCHITECTURE.md) are proposals for the next implementation phase.
