# Pulse

A morning review of traffic, reliability and infrastructure spend for eight services. Start with the largest rise in error rate, then check its volume and absolute errors before escalating.

![Pulse service overview](desktop.png)

[Mobile view](mobile.png) · [Dark theme](dark.png)

## Run

With Node.js 22.12+ run `node server.mjs` and open http://localhost:3000. No installation required. If 3000 is busy, run `$env:PORT=3118; node server.mjs` in PowerShell and open http://localhost:3118.

Run `node --test` for the snapshot, cleaning, filtering, coverage and trend tests. For offline review, extract all files and open index.html in a modern browser. Run `node build-offline.mjs` after changing usage.mjs or the dataset. Restart the server after edits because it reads files at startup.

## Reading the dashboard

- Search services or regions, select a service, or choose a date range. Presets end on the latest dataset day. Select a service row or View service to investigate.
- Requests and errors are sums. Error rate is summed errors divided by summed requests times 100, including for each chart day. Known spend adds non-negative USD charges in cents. Amber points mark incomplete coverage. Missing values break the line.
- KPI comparisons use the preceding equal-length period with complete service-days and, for spend, complete prices. The full month has no earlier history. Try search with Last 7 days for a complete comparison.
- The alert and Change column compare the last seven selected days with the seven before them. Shorter ranges use two equal adjacent windows ending on the final day, dropping an odd extra day. Incomplete windows are skipped. Differences use unrounded rates in percentage points. There is no minimum traffic threshold, so small services can be volatile.
- Hover, tap or use arrow keys on a chart. Table sparklines scale independently to reveal shape. Sorting Daily trend uses the last day's error rate.

## Data decisions

The [October snapshot](https://hiring.id8devhub.com/datasets/service-usage.json) yields 239 service-days, 44,229,319 requests, 167,518 errors (0.379%) and $16,713.25 in known charges. Data quality covers the entire file.

Keep the first row per case-insensitive service, region and date. Oct 12 repeats a payment row. Oct 19 contains a conflicting Payments-API row and lacks web-gateway. Excluding the later row avoids guessing its owner but could undercount traffic. Two missing latencies stay null. The negative Oct 9 search charge may be a credit, so its price is excluded pending confirmation. Traffic stays intact.

## Implementation

Node's HTTP server exposes cleaned rows and notes at `GET /api/usage`. Vanilla JavaScript filters this small response locally. Native SVG, CSS variables and bundled Inter keep the preview offline. Larger histories would need server-side aggregation.

Codex inspected the supplied project, implemented the redesign, added regression tests and exercised the UI in Chrome using Playwright. With more time, confirm the Oct 19 mapping with the source owner and introduce stable service IDs.

## Vercel

Use the directory containing index.html, package.json and api/ as the project root. Choose Other, leave build and output overrides off, and use Node.js 22.12+ or 24. Vercel serves /api/usage through api/usage.js. The local server remains independent. Verify that /api/usage returns JSON with rows and notes after deployment.
