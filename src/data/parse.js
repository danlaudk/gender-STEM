import * as d3 from 'd3';

// Shared constants
export const FGP_INDICATOR = 'FGP.5T8.F500600700';
export const Y_AXIS_RANGE = [18, 52]; // zoom band to avoid misleading truncation

// Hero countries with consistent colours
export const COUNTRY_COLORS = {
  AUS: '#E63946', // Australia — red (hero)
  DEU: '#457B9D', // Germany — steel blue
  ISL: '#6A0572', // Iceland — purple (pro-feminist)
  TUN: '#F4A261', // Tunisia — amber (pro-feminist)
  FIN: '#2A9D8F', // Finland — teal (education leader)
  IND: '#E9C46A', // India — gold (large country)
  USA: '#264653', // USA — dark teal (reference)
};

export const COUNTRY_NAMES = {
  AUS: 'Australia', DEU: 'Germany', ISL: 'Iceland', TUN: 'Tunisia',
  FIN: 'Finland', IND: 'India', USA: 'USA',
  CHE: 'Switzerland', NLD: 'Netherlands', PRT: 'Portugal',
  GBR: 'UK', FRA: 'France', SWE: 'Sweden', NOR: 'Norway',
  DNK: 'Denmark', ITA: 'Italy', ESP: 'Spain', POL: 'Poland',
  BGR: 'Bulgaria', ROU: 'Romania', CZE: 'Czech Republic',
  HUN: 'Hungary', BEL: 'Belgium', AUT: 'Austria', GRC: 'Greece',
  KOR: 'South Korea', JPN: 'Japan', CHN: 'China',
  IDN: 'Indonesia', THA: 'Thailand', VNM: 'Vietnam',
  PHL: 'Philippines', MYS: 'Malaysia', PAK: 'Pakistan',
  BGD: 'Bangladesh', NZL: 'New Zealand',
  LKA: 'Sri Lanka', MNG: 'Mongolia', KAZ: 'Kazakhstan', UZB: 'Uzbekistan',
  KGZ: 'Kyrgyzstan', NPL: 'Nepal', WSM: 'Samoa', PNG: 'Papua New Guinea',
  TJK: 'Tajikistan', KHM: 'Cambodia', MMR: 'Myanmar', LAO: 'Laos',
  BTN: 'Bhutan', SLB: 'Solomon Islands', VUT: 'Vanuatu', TON: 'Tonga',
  FJI: 'Fiji',
};

// Regional aggregate geoUnit codes
export const REGIONS = {
  'SDG: Europe and Northern America': { label: 'Europe & N. America', color: '#457B9D' },
  'SDG: Eastern and South-Eastern Asia': { label: 'E. & SE Asia', color: '#E9C46A' },
  'SDG: Southern Asia': { label: 'Southern Asia', color: '#F4A261' },
  'SDG: Sub-Saharan Africa': { label: 'Sub-Saharan Africa', color: '#6A0572' },
  'SDG: Northern Africa and Western Asia': { label: 'N. Africa & W. Asia', color: '#2A9D8F' },
  'SDG: Latin America and the Caribbean': { label: 'Latin America', color: '#E76F51' },
  'SDG: Oceania (excluding Australia and New Zealand)': { label: 'Oceania (excl. AU/NZ)', color: '#264653' },
  'WB: East Asia & Pacific': { label: 'E. Asia & Pacific (WB)', color: '#E9C46A' },
  'WB: Europe & Central Asia': { label: 'Europe & C. Asia (WB)', color: '#457B9D' },
  'WB: South Asia': { label: 'South Asia (WB)', color: '#F4A261' },
  'WB: Sub-Saharan Africa': { label: 'Sub-Saharan Africa (WB)', color: '#6A0572' },
  'WB: Middle East & North Africa': { label: 'MENA (WB)', color: '#2A9D8F' },
  'WB: Latin America & Caribbean': { label: 'Latin Am. (WB)', color: '#E76F51' },
};

// Load and parse the CSV data
export async function loadData(url = '/data.csv') {
  const text = await d3.text(url);
  const raw = d3.csvParseRows(text, (d, i) => {
    if (i === 0) return null; // skip header
    return {
      indicatorId: d[0],
      geoUnit: d[1],
      year: +d[2],
      value: d[3] !== '' ? +d[3] : null,
      qualifier: d[4] || null,
      magnitude: d[5] || null,
    };
  }).filter(Boolean);

  // Filter to FGP indicator only, with valid values
  const fgp = raw.filter(d => d.indicatorId === FGP_INDICATOR && d.value != null);

  // Separate countries (3-letter codes) from aggregates (contain ':')
  const countries = fgp.filter(d => /^[A-Z]{3}$/.test(d.geoUnit));
  const aggregates = fgp.filter(d => d.geoUnit.includes(':'));

  return { raw, fgp, countries, aggregates };
}

// Get latest value for each country (nearest to targetYear within ±yearTolerance)
export function getCrossSection(countries, targetYear, yearTolerance = 3) {
  const map = d3.group(countries, d => d.geoUnit);
  const result = [];
  for (const [geo, rows] of map) {
    // Find closest year to target
    const closest = rows.reduce((best, d) => {
      const diff = Math.abs(d.year - targetYear);
      return diff < best.diff ? { diff, row: d } : best;
    }, { diff: Infinity, row: null });

    if (closest.diff <= yearTolerance && closest.row) {
      result.push({ geoUnit: geo, value: closest.row.value, year: closest.row.year });
    }
  }
  return result;
}

// Compute median for a set of values
export function medianValue(arr) {
  const sorted = arr.filter(v => v != null).sort(d3.ascending);
  return d3.median(sorted);
}

// Get time series for a specific country
export function getCountrySeries(countries, geoUnit) {
  return countries
    .filter(d => d.geoUnit === geoUnit)
    .sort((a, b) => a.year - b.year);
}

// Western European country codes for Viz 2
export const WESTERN_EUROPE = [
  'AUT', 'BEL', 'CHE', 'CZE', 'DEU', 'DNK', 'ESP', 'FIN', 'FRA', 'GBR',
  'GRC', 'HUN', 'ISL', 'ITA', 'NLD', 'NOR', 'POL', 'PRT', 'ROU', 'SWE',
  'BGR',
];

// Asian country codes for Viz 2
export const ASIA = [
  'BGD', 'BTN', 'IND', 'KOR', 'JPN', 'IDN', 'MYS', 'NPL', 'PAK', 'PHL',
  'THA', 'VNM', 'LKA', 'KAZ', 'UZB', 'KGZ', 'TJK', 'MNG', 'KHM', 'MMR',
  'LAO',
];

// Oceania for Viz 2
export const OCEANIA = ['AUS', 'NZL', 'PNG', 'FJI', 'SLB', 'VUT', 'WSM', 'TON'];
