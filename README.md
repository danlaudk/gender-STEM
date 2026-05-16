# Gender Gap in STEM Tertiary Education — Data Visualizations

Three interactive D3.js visualizations exploring the percentage of female graduates from STEM tertiary programmes across countries and over time. Data: UIS/World Bank indicator FGP.5T8.F500600700.

All vibe-coded

## Quickstart

```bash
npm install
npm run dev
```

Open http://localhost:5173

---

## Viz 1: The World at a Glance

**[Open](http://localhost:5173/viz1.html)**

An animated choropleth world map that cycles through four snapshots (2000, 2008, 2016, 2023), coloring each country by its % female STEM graduates. Hero country pins highlight seven countries chosen for narrative reasons: **Relatively feminist** Iceland (33-43%) and Tunisia (43-55%, one of the few above 50%); **education leader** Finland (surprisingly only 27-33%); **large country** India (42-46%, steady growth); and **reference countries** USA (31-38%), Germany (21-29%), and Australia (30-34%, remarkably stable). A callout contrasts Switzerland (~15%) with Portugal (~40%) — a 25 percentage-point spread within one region. A sidebar shows regional medians.

**Data-design decisions (mostly the AI):**
- **4 frames, not a continuous animation** — the data is too sparse (countries have data only every few years) for year-by-year animation to be meaningful. Four well-spaced snapshots at ~8-year intervals cover the full range while having enough data coverage per frame.
- **Diverging color scale (RdBu) centered at 35%** — values cluster around 25-40%, so centering at 35% maximizes contrast. Red = lower participation, blue = higher. The full 18-52% range is shown without truncation.
- **Nearest-year ±3 years for cross-sections** — since no country has data every year, each frame uses the closest available data point within a 3-year window. This trades temporal precision for geographic completeness.
- **Switzerland vs Portugal callout** — chosen because it's the widest intra-Western-Europe spread (~25 percentage points), and it's non-obvious: neither country is typically associated with extreme gender gaps in education. The European dispersion is actually vast: Spain is *declining* (from ~31% down to ~27%), while the Netherlands grew massively from ~18% to ~33%. Germany sits lower than Italy and Bulgaria.

---

## Viz 2: Three Worlds

**[Open](http://localhost:5173/viz2.html)**

Three side-by-side panels showing Western Europe (21 countries), Asia (12 countries), and Australia-Oceania (3 countries). Each country occupies a fixed row. A translucent "contrail" bar shows the range of values that country has historically achieved, and a dot marks its current position. If the dot extends beyond the contrail, the country has reached a new high (or low). An animated slider lets you scroll through years 2000-2023.

**Data-design decisions:**
- **Fixed country rows, not value-positioned dots** — countries stay in the same vertical position regardless of year. This makes it possible to track a specific country's movement over time without it jumping to a different position. Rows are sorted by 2023 value (highest at top).
- **Contrails show historical range, not all-time range** — the contrail is computed from years *before* the current slider year, so it grows dynamically as you animate forward. This means the contrail represents "where has this country been up to this point" — if the dot is beyond the contrail edge, you can see it's breaking new ground in real time.
- **Always-visible labels** — every country name is permanently shown to the left of its row. With fixed vertical positions (24px apart), labels never overlap.
- **Hero countries get individual colors** — the seven narrative countries are colored with the shared `COUNTRY_COLORS` palette. In Europe specifically, the highlighted set (Switzerland, Portugal, Germany, Italy, Bulgaria, France, UK, Sweden) covers the full spread: Switzerland at the bottom (~26%) through Portugal at the top (~37%), with Germany notably lower than Italy and Bulgaria. All other countries use the region's color, creating a visual hierarchy without clutter.
- **Three specific regions** — Western Europe was chosen to show the surprising internal dispersion. Asia to contrast developed vs developing. Oceania to highlight Australia's remarkably stable trajectory (30-34% across 19 data points spanning 2000-2023).

---

## Viz 3: Trajectories

**[Open](http://localhost:5173/viz3.html)**

An animated line chart tracking 7 countries from 2000 to 2025. Australia is the thick "hero" line in red (stable at 30-34%). Countries animate in with a staggered horse-race reveal. Subtle background ribbons show regional median bands. Annotations appear at key moments: "Tunisia above 50%" (one of the few countries where women outnumber men in STEM), "Finland surprisingly low" (27-33% — counterintuitive for a celebrated education system), "India passes Australia" (~2013, when India's 42-46% steady growth crossed Australia's flat 30-34%), and "Australia remarkably stable".

**Data-design decisions:**
- **Gaps, not interpolation** — `d3.line().defined()` creates breaks in the line where no data exists. Germany, for example, has a notable gap from 2003-2014. Interpolating would create false precision; the gaps honestly communicate "we don't know what happened here."
- **Y-axis 18-52%, not 0-100%** — all values fall in this band. Showing 0-100% would compress the meaningful differences into a thin strip and visually understate the gender gap.
- **Australia as hero (thick red line)** — the visualization's narrative purpose is partly to contextualize Australia's position. The thick line, "HERO" label, and annotations about stability all serve this.
- **Staggered animation** — countries enter sequentially (Australia first) rather than all at once. This creates a "horse race" reveal that draws attention to each country's trajectory individually before showing the full picture.
- **Regional ribbons at ±3%** — the background bands show where the regional median sits, giving context for whether a country is above or below its regional average. Only 3 regions shown to avoid visual noise.
- **Annotations triggered at specific animation progress points** — they appear as the relevant part of the line is being drawn, so the viewer sees the annotation at the same time as the data point it refers to.

### terminology

"hero" merely in the sense of 'main character'

---

## Data Notes

The dataset covers 157 countries from 2000-2025 with the indicator `FGP.5T8.F500600700` (% female graduates from Science, Technology, Engineering and Mathematics programmes in tertiary education). Data is sparse: countries typically have 11-44 data points across the full range, not one per year. Values range roughly 15-55%, with most countries between 25-40%.
