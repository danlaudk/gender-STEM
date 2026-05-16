# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Quickstart

```bash
npm install
npm run dev      # Starts Vite dev server at http://localhost:5173
npm run build    # Production build to dist/
```

## Architecture

**Stack**: Vite + D3.js (v7) + vanilla JS. No framework. ESM modules via Vite.

**Data source**: `public/data.csv` — UIS/World Bank indicator `FGP.5T8.F500600700` (% female STEM tertiary graduates by country by year). Served statically at `/data.csv`. Two indicators exist in the CSV; only FGP is used.

**Shared data layer**: `src/data/parse.js` — single module imported by all 3 visualizations. Exports:
- `loadData()` — fetches and parses CSV, filters to FGP indicator, separates countries (3-letter ISO) from aggregates (prefixed `SDG:`, `WB:`, etc.)
- `getCrossSection(countries, year, tolerance=3)` — nearest-year lookup for a given target year, handles sparsity
- `getCountrySeries(countries, geoUnit)` — full time series for one country
- `COUNTRY_COLORS` — consistent 7-color palette for hero countries
- `COUNTRY_NAMES` — ISO3-to-name mapping
- `Y_AXIS_RANGE = [18, 52]` — zoom band (proportions typically 20-50%, NOT 0-100)
- `WESTERN_EUROPE`, `ASIA`, `OCEANIA` — country group arrays for Viz 2

**Three visualizations**, each an independent page with its own entry point:
- `viz1.html` → `src/viz1/main.js` — Animated choropleth world map
- `viz2.html` → `src/viz2/main.js` — Regional distribution with contrails
- `viz3.html` → `src/viz3/main.js` — Animated trajectory line chart
- `index.html` — Navigation hub linking to all three

**Map data**: `public/countries-110m.json` (world-atlas v2 topojson). Feature IDs are ISO 3166-1 numeric strings — `src/viz1/main.js` has a lookup table `ISO_NUMERIC_TO_ALPHA3` to map them to the 3-letter codes used in the data.

## Key Data Constraints

- **Sparse sampling**: Countries have 11-44 data points spanning 2000-2025, not every year. Never assume continuous yearly data.
- **Cross-sections use nearest-year**: `getCrossSection()` with ±3 year tolerance. Medians for a single year can mislead due to sparse coverage.
- **Great dispersion**: European countries range ~15-45%. Small countries can have volatile swings.
- **Axis range is 18-52%**: Do NOT use 0-100% — it's misleading given where the data actually sits.

## Viz-Specific Notes

### Viz 1 (Map)
- Uses `topojson-client` to extract features from world-atlas
- 4-frame animation: 2000, 2008, 2016, 2023 with auto-play
- Hero country pins and Switzerland-vs-Portugal callout are editorial choices
- Color scale: `d3.interpolateRdBu` diverging at 35%

### Viz 2 (Regions)
- Three panels: Western Europe, Asia, Australia-Oceania
- Fixed country rows (sorted by 2023 value, never reorder on year change)
- Contrails show historical min/max from years BEFORE the current slider year (grows with time)
- Hero countries get individual colors from `COUNTRY_COLORS`; others use region color

### Viz 3 (Trajectories)
- `d3.line().defined()` creates gaps for missing years — never interpolate
- Animation uses `stroke-dasharray` reveal with staggered entry per country
- Regional median bands: ±3% ribbons from SDG aggregate data

## Visual Testing

### Option 1: Screenshot script (recommended, self-contained)

A Playwright-based screenshot script is included as a dev dependency. Any agent with Bash access can run it — no MCP configuration needed.

```bash
node scripts/screenshot.mjs                                          # Screenshot all 3 pages
node scripts/screenshot.mjs http://localhost:5173/viz1.html viz1.png  # Single page
```

This outputs PNG files and reports any console errors. Use it for visual review in agent teams: spawn a reviewer agent that runs this script and inspects the output.

### Option 2: Playwright MCP server (requires global config)

If you want live browser interaction (clicking, hovering, DOM inspection), you can declare the Playwright MCP server in `~/.claude/settings.json`:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-playwright"]
    }
  }
}
```

This gives the main session `mcp__playwright__browser_*` tools (navigate, screenshot, snapshot, click, evaluate). However, **subagents spawned by the team lead do NOT inherit MCP tool connections** — only the team lead can use them. If you need agents to do live browser testing, use Option 1 instead.

### Working with agent teams

- Subagents cannot use MCP Playwright tools regardless of `mode` setting. Use the screenshot script (Option 1) or have the team lead do browser testing and relay feedback.
- Spawn agents with `mode: "bypassPermissions"` to avoid Bash/file permission gates.
- Subagents go idle after each turn — this is normal. Send them a message to wake them.
- Do NOT send conflicting messages (shutdown requests + work requests) to the same agent simultaneously — it can cause the agent to freeze.
