# SpendOptix's Inventory Explorer

A working inventory explorer for Indian OTT, CTV, app and web ad inventory. A planner can filter properties, see matches, and inspect how every value was derived.

## What it does

- **Filters (AND across groups, OR within a group):** Platform, Media type, Environment, Geography, Content category, Language, Floor CPM (₹) range, Affinity, Gender, Age, Household income. Filters stay available when others change. Apply + Clear all.
- **Results:** true match count, average/median CPM, combined reach and Top-8-metro reach for the current results. Sorting on every numeric column.
- **Detail drawer (per property):** every field with its value, whether it is known or estimated, the estimation method, and confidence (High/Medium/Low). Also shows metro reach, filtered reach for the active filters, and a budget/reach estimate.
- **Data quality handling:** name variants merged into canonical properties (e.g. Aaj Tak web + CTV, JioHotstar OTT + CTV, JioTV+/Jiotv+, ZEE5 OTT+CTV). CPM outliers flagged (Samsung TV Plus). Global/niche apps flagged with notes. Splits add to 100%, floor CPM never exceeds CPM, no live property shows zero reach.
- **Extras:** budget/reach estimator (budget ÷ CPM × 1,000 impressions; reach at frequency 3), shortlist, CSV export of the current view, and a "paste a brief, get filters" parser.

## The test brief

The sample brief is pre-wired (click **"Try the sample brief"**):

> Reach women 25–34 in metros, Hindi and English, on premium video, under ₹250 CPM.

It applies: Gender=Female, Age=25–34, Geography=Top 8 metros, Language=Hindi+English, Media=Video, Environment=OTT+CTV, Floor CPM ≤ ₹250. Top results include JioHotstar, ZEE5, Aaj Tak (CTV), JioTV+ and regional OTTs that carry Hindi/English premium video inventory in metros under ₹250 — each row opens to a full explanation of why.

## Screenshots

| Full inventory | Sample brief applied |
| --- | --- |
| ![Inventory overview with all 26 mapped properties](docs/screenshots/01-inventory-overview.png) | ![Sample brief applied with seven filters and 15 matches](docs/screenshots/02-sample-brief.png) |

| Property detail drawer | Empty state |
| --- | --- |
| ![Property detail drawer showing known and estimated fields, confidence, and derivation notes](docs/screenshots/03-property-details.png) | ![No-match empty state with suggested actions](docs/screenshots/04-empty-state.png) |

Screenshots were captured from the production build after final testing.

## Data & assumptions

- Source: `public/inventory-sample.csv` (30 rows). Normalised into 26 canonical properties (merges noted in the detail view).
- **Known** = taken directly from the sample/source row (name, type, CPM, monthly users, source URL, declared language/platform where explicit).
- **Estimated** = derived by transparent heuristics (documented per field in the drawer):
  - *Floor CPM*: category/platform discount off card CPM (lower for web display, smaller for premium/CTV video); always < CPM.
  - *Gender/age/income*: based on property category, language market, and platform norms (e.g. finance skews male/affluent, kids skews young-parent households, short-drama skews young/female/value). No two properties share an identical full profile unless genuinely similar.
  - *Top-8 metro reach*: metro share % by category (metros over-index for English/finance/CTV/tech; under-index for regional/news/utility), distributed across Mumbai, Delhi NCR, Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad.
  - *Affinities*: inferred from content category and audience.
  - *Confidence*: High when directly supported by source/category fact; Medium for modelled splits; Low where public audience data is scarce (niche/global apps).
- Reach is a planning estimate (directional), not a delivery guarantee. Filtered reach = base reach × selected audience proportions.

## Run locally

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
npm run preview
```

## Deploy

The app is a static Vite build (`dist/`). Deploy the `dist` folder to Netlify/Vercel (build command `npm run build`, output `dist`), or run `npm run preview` locally.

## Notes

- "Paste a brief, get filters" uses a built-in rule parser that maps common planner phrases (gender, age band, metros, languages, premium video, CPM caps) to filters. If you add `VITE_GROQ_API_KEY` in `.env` (see `.env.example`), the brief parser will use that Groq endpoint for more flexible phrasing and fall back to the local parser if unavailable.
- Currency is INR (₹). Numbers use Indian grouping where displayed.
