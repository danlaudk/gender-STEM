// Viz 1: The World at a Glance — Animated choropleth world map
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import { loadData, getCrossSection, medianValue, COUNTRY_COLORS, COUNTRY_NAMES, REGIONS, Y_AXIS_RANGE } from '../data/parse.js';
const world = await (await fetch('/countries-110m.json')).json();
const countriesGeo = feature(world, world.objects.countries);
const countryFeatures = countriesGeo.features;
const countryIdToGeo = new Map(countryFeatures.map(f => [f.id, f]));

// Map ISO 3-letter codes to numeric IDs used by world-atlas
// world-atlas uses ISO 3166-1 numeric codes as feature.id (as strings)
// We need to map these to ISO 3166-1 alpha-3 codes used in the data
const ISO_NUMERIC_TO_ALPHA3 = {
  '4': 'AFG', '248': 'AXA', '8': 'ALB', '12': 'DZA', '16': 'ASM', '20': 'AND',
  '24': 'AGO', '660': 'ATA', '10': 'ATA', '28': 'ATG', '32': 'ARG', '51': 'ARM',
  '533': 'ABW', '36': 'AUS', '40': 'AUT', '31': 'AZE', '44': 'BHS', '48': 'BHR',
  '50': 'BGD', '52': 'BRB', '112': 'BLR', '56': 'BEL', '84': 'BLZ', '204': 'BEN',
  '60': 'BMU', '64': 'BTN', '68': 'BOL', '535': 'BES', '70': 'BIH', '72': 'BWA',
  '74': 'BVT', '76': 'BRA', '86': 'IOT', '96': 'BRN', '100': 'BGR', '854': 'BFA',
  '108': 'BDI', '116': 'KHM', '120': 'CMR', '124': 'CAN', '132': 'CPV', '136': 'CYM',
  '140': 'CAF', '148': 'TCD', '152': 'CHL', '156': 'CHN', '162': 'CXR', '166': 'CCK',
  '170': 'COL', '174': 'COM', '178': 'COG', '180': 'COD', '184': 'COK', '188': 'CRI',
  '191': 'HRV', '192': 'CUB', '531': 'CUW', '196': 'CYP', '203': 'CZE', '208': 'DNK',
  '262': 'DJI', '212': 'DMA', '214': 'DOM', '218': 'ECU', '222': 'SLV', '226': 'GNQ',
  '232': 'ERI', '233': 'EST', '231': 'ETH', '238': 'FLK', '234': 'FRO', '242': 'FJI',
  '246': 'FIN', '250': 'FRA', '254': 'GUF', '258': 'PYF', '260': 'ATF', '266': 'GAB',
  '268': 'GMB', '270': 'GEO', '239': 'GSG', '328': 'GRL', '276': 'DEU', '268': 'GHA',
  '288': 'GIB', '292': 'GRC', '300': 'GRL', '304': 'GRD', '308': 'GLP', '312': 'GUM',
  '316': 'GTM', '320': 'GGY', '831': 'GGY', '324': 'GIN', '328': 'GNB', '332': 'GUY',
  '336': 'HTI', '340': 'HMD', '344': 'HKG', '348': 'HUN', '352': 'ISL', '356': 'IND',
  '360': 'IDN', '364': 'IRN', '368': 'IRQ', '372': 'IRL', '833': 'IMN', '376': 'ISR',
  '380': 'ITA', '384': 'CIV', '388': 'JAM', '392': 'JPN', '398': 'KAZ', '400': 'JOR',
  '404': 'KEN', '408': 'PRK', '410': 'KOR', '414': 'KWT', '417': 'KGZ', '418': 'LAO',
  '422': 'LBN', '426': 'LSO', '428': 'LVA', '430': 'LBR', '434': 'LBY', '438': 'LIE',
  '440': 'LTU', '442': 'LUX', '446': 'MAC', '450': 'MDG', '454': 'MWI', '458': 'MYS',
  '462': 'MDV', '466': 'MLI', '470': 'MLT', '584': 'MHL', '474': 'MTQ', '478': 'MRT',
  '480': 'MUS', '175': 'MYT', '484': 'MEX', '583': 'FSM', '498': 'MDA', '492': 'MCO',
  '496': 'MNG', '499': 'MNE', '500': 'MSR', '504': 'MAR', '508': 'MOZ', '104': 'MMR',
  '516': 'NAM', '520': 'NRU', '524': 'NPL', '528': 'NLD', '530': 'CUW', '531': 'ABW',
  '533': 'SXM', '540': 'NCL', '548': 'NZL', '554': 'NIU', '558': 'NIC', '562': 'NER',
  '566': 'NGA', '570': 'NIU', '574': 'NFK', '580': 'MNP', '581': 'UMI', '584': 'MHL',
  '585': 'PLW', '586': 'PAK', '591': 'PAN', '598': 'PNG', '600': 'PRY', '604': 'PER',
  '608': 'PHL', '612': 'PCN', '616': 'POL', '620': 'PRT', '630': 'PRI', '634': 'QAT',
  '638': 'REU', '642': 'ROU', '643': 'RUS', '646': 'RWA', '659': 'BLM', '662': 'LCA',
  '663': 'MAF', '666': 'SPM', '670': 'VCT', '887': 'YEM', '674': 'SMR', '682': 'SAU',
  '688': 'SEN', '690': 'SRB', '694': 'SYC', '702': 'SLE', '703': 'SGP', '704': 'VNM',
  '705': 'SVN', '706': 'SOM', '710': 'ZAF', '716': 'ZWE', '724': 'ESP', '732': 'SDS',
  '728': 'SSD', '740': 'SUR', '744': 'SJM', '748': 'SWZ', '752': 'SWE', '756': 'CHE',
  '760': 'SYR', '762': 'TJK', '764': 'THA', '768': 'TGO', '772': 'TKL', '776': 'TON',
  '780': 'TTO', '784': 'ARE', '788': 'TUN', '792': 'TUR', '795': 'TKM', '796': 'TCA',
  '798': 'TUV', '800': 'UGA', '804': 'UKR', '784': 'ARE', '826': 'GBR', '834': 'TZA',
  '840': 'USA', '850': 'VIR', '858': 'URY', '860': 'UZB', '862': 'VEN', '548': 'VUT',
  '704': 'VNM', '548': 'VUT', '876': 'WLF', '732': 'ESH', '887': 'YEM', '894': 'ZMB',
  '716': 'ZWE', '716': 'ZWE'
};

const idToIso3 = new Map();
const iso3ToId = new Map();

// Build the maps from the ISO mapping
// Note: world-atlas uses string IDs (e.g., "840" for USA)
// We support both padded (e.g., "004") and unpadded (e.g., "4") string lookups
for (const [numeric, alpha3] of Object.entries(ISO_NUMERIC_TO_ALPHA3)) {
  const id = numeric.padStart(3, '0');
  const unpadded = numeric;
  const numericId = parseInt(numeric, 10);

  // Store with padded key (world-atlas standard)
  idToIso3.set(id, alpha3);
  // Also store with unpadded key for robustness
  idToIso3.set(unpadded, alpha3);
  // And as number for extra safety
  idToIso3.set(numericId, alpha3);

  iso3ToId.set(alpha3, id);
}

const { fgp, countries: allCountries, aggregates } = await loadData('/data-viz1.csv');

// Animation frames - years to show
const FRAMES = [2000, 2008, 2016, 2023];
let currentFrame = 0;
let isPlaying = true;
let animationTimer = null;

// Hero countries to highlight with pins
const HERO_COUNTRIES = ['AUS', 'DEU', 'ISL', 'TUN', 'FIN', 'IND', 'USA'];

// Callout countries
const CALLOUT_PAIR = { switzerland: 'CHE', portugal: 'PRT' };

// State
const frameData = new Map();

// Pre-compute data for each frame
for (const year of FRAMES) {
  const crossSection = getCrossSection(fgp, year, 3);
  const valueByCountry = new Map(crossSection.map(d => [d.geoUnit, d.value]));
  frameData.set(year, { crossSection, valueByCountry });
}

// Compute regional medians for each frame
function getRegionalMedians(year) {
  const { valueByCountry } = frameData.get(year);
  const medians = [];

  // Map countries to their SDG regions based on aggregates
  const regionCountries = new Map();

  // Build mapping from country to region using aggregates data
  const regionAggregates = aggregates.filter(d => d.geoUnit.startsWith('SDG:'));
  regionAggregates.forEach(d => {
    const regionName = d.geoUnit;
    // This is approximate - we'd need a proper country-to-region mapping
    // For now, skip detailed regional breakdown
  });

  // Use simple regional groupings based on continent
  const regions = {
    'Europe': ['DEU', 'FRA', 'GBR', 'ITA', 'ESP', 'NLD', 'BEL', 'AUT', 'CHE', 'PRT', 'GRC', 'SWE', 'NOR', 'DNK', 'FIN', 'ISL', 'IRL', 'POL', 'CZE', 'HUN', 'ROU', 'BGR', 'HRV', 'SVK', 'SVN', 'LTU', 'LVA', 'EST', 'LUX', 'MLT', 'CYP', 'ALB', 'MKD', 'SRB', 'MNE', 'BIH', 'AND', 'MCO', 'SMR', 'LIE', 'XKX'],
    'Asia': ['CHN', 'IND', 'IDN', 'PAK', 'BDG', 'JPN', 'PHL', 'VNM', 'TUR', 'IRN', 'THA', 'MMR', 'KOR', 'COL', 'KAZ', 'AFG', 'NPL', 'MYS', 'UZB', 'SAU', 'YEM', 'IRQ', 'SYR', 'KGZ', 'KHM', 'LAO', 'TJK', 'TKM', 'OMN', 'LBN', 'JOR', 'AZE', 'ISR', 'ARE', 'QAT', 'KWT', 'BHR', 'SGP', 'MNG', 'LBY', 'TUN', 'MAR', 'DZA', 'EGY', 'SDN', 'GEO', 'ARM', 'BLR', 'CUB'],
    'Africa': ['NGA', 'ETH', 'EGY', 'COD', 'TZA', 'ZAF', 'KEN', 'UGA', 'DZA', 'SDN', 'MAR', 'AGO', 'MOZ', 'GHA', 'MDG', 'CMR', 'CIV', 'SEN', 'TUN', 'BFA', 'MLI', 'BWA', 'ZWE', 'GIN', 'TCD', 'SLE', 'LBR', 'NER', 'MBB', 'ZMB', 'SEN', 'MWI', 'SOM', 'GNB', 'ERI', 'RWA', 'BEN', 'TGO', 'COG', 'SSD', 'GAB', 'LBY', 'Caf', 'STP', 'MUS', 'COM', 'SYC', 'GNQ', 'GMB', 'SWZ', 'LSO', 'DJI'],
    'Americas': ['USA', 'BRA', 'MEX', 'ARG', 'CAN', 'COL', 'PER', 'VEN', 'CHL', 'ECU', 'GTM', 'CUB', 'HND', 'BOL', 'DOM', 'PRY', 'SLV', 'NIC', 'CRI', 'PAN', 'URY', 'PRI', 'JAM', 'TTO', 'HTI', 'BLZ', 'GUY', 'SUR', 'ATG', 'BHS', 'BRB', 'CPV', 'GNQ'],
    'Oceania': ['AUS', 'NZL', 'PNG', 'FJI', 'SLB', 'VUT', 'WSM', 'TON', 'MHL', 'FSM', 'PLW', 'KIR', 'NRU', 'TUV', 'MNP', 'ASM'],
  };

  for (const [region, countryCodes] of Object.entries(regions)) {
    const values = countryCodes
      .map(code => valueByCountry.get(code))
      .filter(v => v !== undefined);
    if (values.length > 0) {
      medians.push({ region, median: medianValue(values) });
    }
  }

  const FIXED_ORDER = ['Oceania', 'Americas', 'Asia', 'Europe', 'Africa'];
  return medians.sort((a, b) => FIXED_ORDER.indexOf(a.region) - FIXED_ORDER.indexOf(b.region));
}

// ============================================================================
// IMPROVED COLOR SCALE: Use a perceptually uniform diverging scale
// D3's RdBu is Red-Blue, which is more intuitive than Red-Yellow-Green
// Low values = Red (bad), High values = Blue (good)
// ============================================================================
const divergingScale = d3.scaleDiverging()
  .interpolator(d3.interpolateRdBu)
  .domain([Y_AXIS_RANGE[0], 35, Y_AXIS_RANGE[1]]);

// ============================================================================
// RESPONSIVE SETUP with proper viewBox and debounce
// ============================================================================
const container = document.getElementById('chart');
container.innerHTML = '';

const margin = { top: 70, right: 320, bottom: 100, left: 20 };
let containerWidth = container.clientWidth;
let containerHeight = container.clientHeight;

let width = containerWidth - margin.left - margin.right;
let height = containerHeight - margin.top - margin.bottom;

const svg = d3.select('#chart')
  .append('svg')
  .attr('width', '100%')
  .attr('height', '100%')
  .attr('viewBox', `0 0 ${containerWidth} ${containerHeight}`)
  .attr('preserveAspectRatio', 'xMidYMid meet');

// ============================================================================
// STYLES - CSS for better visual polish
// ============================================================================
svg.append('style').text(`
  .hero-label {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-weight: 600;
    text-shadow: 0 1px 3px rgba(255,255,255,0.9), 0 1px 3px rgba(255,255,255,0.9);
    pointer-events: none;
  }
  .hero-value {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-weight: 500;
    text-shadow: 0 1px 2px rgba(255,255,255,0.8);
    pointer-events: none;
  }
  .callout-text {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }
  .axis-label {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 11px;
    fill: #555;
  }
  .legend-title {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-weight: 600;
    font-size: 13px;
  }
  .country-path {
    transition: stroke-width 0.15s ease;
  }
  .country-path:hover {
    stroke-width: 2 !important;
    stroke: #333 !important;
  }
`);

// ============================================================================
// MAIN MAP GROUP
// ============================================================================
const mapGroup = svg.append('g')
  .attr('transform', `translate(${margin.left},${margin.top})`);

// Projection - using better fit
const projection = d3.geoMercator()
  .fitSize([width, height], { type: 'FeatureCollection', features: countryFeatures })
  .precision(0.1);

const path = d3.geoPath().projection(projection);

// ============================================================================
// TITLE AND SUBTITLE
// ============================================================================
const titleGroup = svg.append('g')
  .attr('transform', `translate(${margin.left + width / 2}, 30)`);

titleGroup.append('text')
  .attr('text-anchor', 'middle')
  .attr('font-size', '26px')
  .attr('font-weight', '700')
  .attr('fill', '#222')
  .text('Female STEM Graduates Over Time');

const subtitle = titleGroup.append('text')
  .attr('y', 24)
  .attr('text-anchor', 'middle')
  .attr('font-size', '14px')
  .attr('fill', '#666')
  .text('');

// ============================================================================
// COUNTRIES LAYER
// ============================================================================
const countries = mapGroup.selectAll('path')
  .data(countryFeatures)
  .join('path')
  .attr('class', 'country-path')
  .attr('d', path)
  .attr('stroke', '#fff')
  .attr('stroke-width', 0.7)
  .attr('fill', '#f0f0f0');

// ============================================================================
// HERO PINS GROUP - with better layering
// ============================================================================
const pinsGroup = mapGroup.append('g').attr('class', 'hero-pins');

// ============================================================================
// CALLOUT ANNOTATION GROUP
// ============================================================================
const calloutGroup = mapGroup.append('g').attr('class', 'callout-annotation');

// ============================================================================
// IMPROVED LEGEND with more ticks and better layout
// ============================================================================
const legendGroup = svg.append('g')
  .attr('transform', `translate(${margin.left + width - 200}, ${height + margin.top + 25})`);

const legendWidth = 200;
const legendHeight = 18;

// Legend gradient with more stops for smooth gradient
const gradientId = 'legend-gradient';
const defs = svg.append('defs');

// Add filter for subtle shadow
const filterId = 'shadow-filter';
defs.append('filter')
  .attr('id', filterId)
  .attr('x', '-20%')
  .attr('y', '-20%')
  .attr('width', '140%')
  .attr('height', '140%')
  .html(`
    <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
    <feOffset dx="0" dy="1" result="offsetblur"/>
    <feComponentTransfer>
      <feFuncA type="linear" slope="0.3"/>
    </feComponentTransfer>
    <feMerge>
      <feMergeNode/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>
  `);

const gradient = defs.append('linearGradient')
  .attr('id', gradientId)
  .attr('x1', '0%')
  .attr('x2', '100%');

// Add more gradient stops for smoother appearance
for (let i = 0; i <= 10; i++) {
  const t = i / 10;
  const value = Y_AXIS_RANGE[0] + t * (Y_AXIS_RANGE[1] - Y_AXIS_RANGE[0]);
  gradient.append('stop')
    .attr('offset', `${t * 100}%`)
    .attr('stop-color', divergingScale(value));
}

legendGroup.append('rect')
  .attr('width', legendWidth)
  .attr('height', legendHeight)
  .attr('fill', `url(#${gradientId})`)
  .attr('stroke', '#bbb')
  .attr('stroke-width', 1)
  .attr('rx', 3);

// Legend title
legendGroup.append('text')
  .attr('x', legendWidth / 2)
  .attr('y', -12)
  .attr('text-anchor', 'middle')
  .attr('class', 'legend-title')
  .attr('fill', '#333')
  .text('Female STEM Graduates (%)');

// Legend ticks - add more for better readability
const legendTicks = [18, 22, 26, 30, 35, 40, 45, 50, 52];
legendTicks.forEach(tick => {
  const x = ((tick - Y_AXIS_RANGE[0]) / (Y_AXIS_RANGE[1] - Y_AXIS_RANGE[0])) * legendWidth;

  // Tick mark
  legendGroup.append('line')
    .attr('x1', x)
    .attr('y1', legendHeight)
    .attr('x2', x)
    .attr('y2', legendHeight + 5)
    .attr('stroke', '#888')
    .attr('stroke-width', 0.5);

  // Tick label
  legendGroup.append('text')
    .attr('x', x)
    .attr('y', legendHeight + 18)
    .attr('text-anchor', 'middle')
    .attr('class', 'axis-label')
    .text(tick);
});

// Add arrow indicators for interpretation
legendGroup.append('text')
  .attr('x', -10)
  .attr('y', legendHeight / 2 + 4)
  .attr('text-anchor', 'end')
  .attr('font-size', '14px')
  .attr('fill', '#d62d20')
  .text('Lower');

legendGroup.append('text')
  .attr('x', legendWidth + 10)
  .attr('y', legendHeight / 2 + 4)
  .attr('text-anchor', 'start')
  .attr('font-size', '14px')
  .attr('fill', '#2166ac')
  .text('Higher');

// ============================================================================
// REGIONAL PANEL - improved styling
// ============================================================================
const panelX = width + margin.left + 10;
const panelY = margin.top + 70;
const panelWidth = 290;
const panelHeight = 220;

const panelGroup = svg.append('g')
  .attr('transform', `translate(${panelX}, ${panelY})`);

// Panel background with shadow
panelGroup.append('rect')
  .attr('width', panelWidth)
  .attr('height', panelHeight)
  .attr('fill', 'white')
  .attr('stroke', '#ccc')
  .attr('stroke-width', 1)
  .attr('rx', 6)
  .attr('filter', `url(#${filterId})`);

// Panel header
panelGroup.append('rect')
  .attr('width', panelWidth)
  .attr('height', 32)
  .attr('fill', '#f8f9fa')
  .attr('stroke', '#ddd')
  .attr('stroke-width', 1)
  .attr('rx', 6)
  .attr('clip-path', 'inset(0 0 70% 0)'); // Only top corners rounded

panelGroup.append('text')
  .attr('x', panelWidth / 2)
  .attr('y', 21)
  .attr('text-anchor', 'middle')
  .attr('font-size', '14px')
  .attr('font-weight', '600')
  .attr('fill', '#333')
  .text('Regional Median %');

const regionalBarsGroup = panelGroup.append('g')
  .attr('transform', 'translate(12, 50)');

// ============================================================================
// CONTROLS - improved styling
// ============================================================================
const controlsY = height + margin.top + 60;
const controlsGroup = svg.append('g')
  .attr('transform', `translate(${margin.left}, ${controlsY})`);

// Play/Pause button with better styling
const playButton = controlsGroup.append('g')
  .style('cursor', 'pointer')
  .on('click', togglePlay)
  .on('mouseover', function() {
    d3.select(this).select('rect').attr('fill', '#e8e8e8');
  })
  .on('mouseout', function() {
    d3.select(this).select('rect').attr('fill', '#f5f5f5');
  });

playButton.append('rect')
  .attr('width', 90)
  .attr('height', 34)
  .attr('fill', '#f5f5f5')
  .attr('stroke', '#aaa')
  .attr('stroke-width', 1)
  .attr('rx', 6);

const playText = playButton.append('text')
  .attr('x', 45)
  .attr('y', 22)
  .attr('text-anchor', 'middle')
  .attr('font-size', '13px')
  .attr('font-weight', '500')
  .attr('fill', '#333')
  .text('Pause');

// Frame indicator with better styling
const frameIndicator = controlsGroup.append('text')
  .attr('x', 110)
  .attr('y', 22)
  .attr('font-size', '15px')
  .attr('font-weight', '600')
  .attr('fill', '#333')
  .text('');

// Timeline bar - improved styling
const timelineWidth = 340;
const timelineGroup = controlsGroup.append('g')
  .attr('transform', 'translate(150, 10)');

// Timeline track
timelineGroup.append('rect')
  .attr('x', 0)
  .attr('y', 2)
  .attr('width', timelineWidth)
  .attr('height', 10)
  .attr('fill', '#e8e8e8')
  .attr('rx', 5);

const frameDots = timelineGroup.selectAll('circle.frame-dot')
  .data(FRAMES.map((y, i) => ({ year: y, index: i })))
  .join('circle')
  .attr('class', 'frame-dot')
  .attr('cx', d => (d.index / (FRAMES.length - 1)) * timelineWidth)
  .attr('cy', 7)
  .attr('r', 7)
  .attr('fill', '#bbb')
  .attr('stroke', 'white')
  .attr('stroke-width', 2)
  .style('cursor', 'pointer')
  .on('click', (event, d) => {
    goToFrame(d.index);
  })
  .on('mouseover', function() {
    d3.select(this).attr('r', 9).attr('fill', '#999');
  })
  .on('mouseout', function() {
    d3.select(this).attr('r', 7).attr('fill', '#bbb');
  });

const activeDot = timelineGroup.append('circle')
  .attr('class', 'active-dot')
  .attr('r', 11)
  .attr('fill', 'none')
  .attr('stroke', '#2563eb')
  .attr('stroke-width', 3);

// Year labels under timeline
timelineGroup.selectAll('text.year-label')
  .data(FRAMES.map((y, i) => ({ year: y, index: i })))
  .join('text')
  .attr('class', 'year-label')
  .attr('x', d => (d.index / (FRAMES.length - 1)) * timelineWidth)
  .attr('y', 28)
  .attr('text-anchor', 'middle')
  .attr('font-size', '11px')
  .attr('font-weight', '500')
  .attr('fill', '#666')
  .text(d => d.year);

// ============================================================================
// TOOLTIP - improved styling
// ============================================================================
const tooltip = d3.select('body').append('div')
  .attr('class', 'viz-tooltip')
  .style('position', 'absolute')
  .style('visibility', 'hidden')
  .style('background-color', 'rgba(255, 255, 255, 0.97)')
  .style('border', '1px solid #bbb')
  .style('padding', '10px 14px')
  .style('border-radius', '6px')
  .style('pointer-events', 'none')
  .style('font-size', '13px')
  .style('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif')
  .style('box-shadow', '0 4px 12px rgba(0,0,0,0.15)')
  .style('z-index', '1000');

// ============================================================================
// UPDATE FUNCTIONS
// ============================================================================
function updateFrame(frameIndex) {
  const year = FRAMES[frameIndex];
  const { valueByCountry, crossSection } = frameData.get(year);

  // Update country colors with smoother transition
  countries
    .transition()
    .duration(700)
    .ease(d3.easeCubicInOut)
    .attr('fill', d => {
      const iso3 = idToIso3.get(d.id);
      if (!iso3) return '#f0f0f0';
      const value = valueByCountry.get(iso3);
      if (value === undefined) return '#e8e8e8';
      return divergingScale(value);
    })
    .attr('opacity', d => {
      const iso3 = idToIso3.get(d.id);
      if (HERO_COUNTRIES.includes(iso3)) return 1;
      const value = valueByCountry.get(iso3);
      return value !== undefined ? 0.95 : 0.25;
    });

  // Update hero pins
  updateHeroPins(year);

  // Update callout
  updateCallout(year);

  // Update regional panel
  updateRegionalPanel(year);

  // Update subtitle with animation year info
  subtitle.text(`Showing nearest data to ${year} (±3 years)`);

  // Update frame indicator
  frameIndicator.text(`Year: ${year}`);

  // Update active dot with animation
  activeDot
    .transition()
    .duration(300)
    .ease(d3.easeCubicOut)
    .attr('cx', (frameIndex / (FRAMES.length - 1)) * timelineWidth)
    .attr('cy', 7);
}

// ============================================================================
// HERO PINS - improved visibility and styling
// ============================================================================
function updateHeroPins(year) {
  const { valueByCountry } = frameData.get(year);

  pinsGroup.selectAll('*').remove();

  HERO_COUNTRIES.forEach(iso3 => {
    const id = iso3ToId.get(iso3);
    if (!id) return;

    const feature = countryIdToGeo.get(id);
    if (!feature) return;

    const value = valueByCountry.get(iso3);
    if (value === undefined) return;

    const centroid = path.centroid(feature);
    if (centroid.some(isNaN)) return;

    const color = COUNTRY_COLORS[iso3] || '#333';

    // Outer glow for visibility
    pinsGroup.append('circle')
      .attr('cx', centroid[0])
      .attr('cy', centroid[1])
      .attr('r', 14)
      .attr('fill', color)
      .attr('opacity', 0.3)
      .transition()
      .duration(500)
      .delay(100)
      .attr('r', 16);

    // Main pin circle with shadow
    const pinGroup = pinsGroup.append('g')
      .attr('transform', `translate(${centroid[0]}, ${centroid[1]})`)
      .style('opacity', 0);

    // Shadow
    pinGroup.append('circle')
      .attr('r', 10)
      .attr('fill', 'rgba(0,0,0,0.2)')
      .attr('transform', 'translate(1, 1)');

    // Main circle
    pinGroup.append('circle')
      .attr('r', 10)
      .attr('fill', color)
      .attr('stroke', 'white')
      .attr('stroke-width', 2.5);

    // Inner highlight
    pinGroup.append('circle')
      .attr('r', 4)
      .attr('fill', 'rgba(255,255,255,0.4)');

    pinGroup.transition()
      .duration(500)
      .delay(150)
      .style('opacity', 1);

    // Country label - larger and more visible
    const name = COUNTRY_NAMES[iso3] || iso3;
    const labelY = centroid[1] - 18;

    // Text background for better readability
    const textBg = pinsGroup.append('rect')
      .attr('x', centroid[0])
      .attr('y', labelY - 11)
      .attr('width', 0)
      .attr('height', 14)
      .attr('fill', 'rgba(255,255,255,0.85)')
      .attr('rx', 3)
      .attr('transform-origin', `${centroid[0]} ${labelY - 4}`)
      .style('opacity', 0);

    const countryLabel = pinsGroup.append('text')
      .attr('x', centroid[0])
      .attr('y', labelY)
      .attr('text-anchor', 'middle')
      .attr('class', 'hero-label')
      .attr('font-size', '11px')
      .attr('fill', color)
      .text(name);

    // Measure and size background
    const textWidth = countryLabel.node()?.getBBox().width || 50;
    textBg
      .transition()
      .duration(400)
      .delay(200)
      .attr('x', centroid[0] - textWidth / 2 - 4)
      .attr('width', textWidth + 8)
      .style('opacity', 1);

    countryLabel
      .transition()
      .duration(500)
      .delay(200)
      .style('opacity', 1);

    // Value label - more prominent
    const valueLabel = pinsGroup.append('text')
      .attr('x', centroid[0])
      .attr('y', centroid[1] + 26)
      .attr('text-anchor', 'middle')
      .attr('class', 'hero-value')
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .attr('fill', '#222')
      .style('opacity', 0)
      .text(`${value.toFixed(1)}%`)
      .transition()
      .duration(500)
      .delay(250)
      .style('opacity', 1);
  });
}

// ============================================================================
// CALLOUT ANNOTATION - more prominent styling
// ============================================================================
function updateCallout(year) {
  const { valueByCountry } = frameData.get(year);

  calloutGroup.selectAll('*').remove();

  const chValue = valueByCountry.get('CHE');
  const ptValue = valueByCountry.get('PRT');

  if (chValue === undefined || ptValue === undefined) return;

  // Get coordinates
  const chId = iso3ToId.get('CHE');
  const ptId = iso3ToId.get('PRT');

  const chFeature = countryIdToGeo.get(chId);
  const ptFeature = countryIdToGeo.get(ptId);

  if (!chFeature || !ptFeature) return;

  const chCentroid = path.centroid(chFeature);
  const ptCentroid = path.centroid(ptFeature);

  if (chCentroid.some(isNaN) || ptCentroid.some(isNaN)) return;

  // Draw connection line with better styling
  calloutGroup.append('line')
    .attr('x1', chCentroid[0])
    .attr('y1', chCentroid[1])
    .attr('x2', ptCentroid[0])
    .attr('y2', ptCentroid[1])
    .attr('stroke', '#dc2626')
    .attr('stroke-width', 2.5)
    .attr('stroke-dasharray', '6,4')
    .attr('opacity', 0)
    .style('pointer-events', 'none')
    .transition()
    .duration(600)
    .attr('opacity', 0.8);

  // Endpoint circles
  [chCentroid, ptCentroid].forEach((centroid, i) => {
    calloutGroup.append('circle')
      .attr('cx', centroid[0])
      .attr('cy', centroid[1])
      .attr('r', 0)
      .attr('fill', i === 0 ? '#dc2626' : '#f59e0b')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)
      .transition()
      .duration(500)
      .delay(200)
      .attr('r', 6);
  });

  // Callout box — fixed in the top-left corner of the map
  const calloutBox = calloutGroup.append('g')
    .attr('class', 'callout-box')
    .attr('transform', 'translate(12, 12)')
    .style('opacity', 0);

  const BOX_W = 234;
  const BOX_H = 110;

  // Shadow
  calloutBox.append('rect')
    .attr('x', 0)
    .attr('y', 0)
    .attr('width', BOX_W)
    .attr('height', BOX_H)
    .attr('fill', 'rgba(0,0,0,0.15)')
    .attr('rx', 6)
    .attr('transform', 'translate(2, 2)');

  // Background
  calloutBox.append('rect')
    .attr('x', 0)
    .attr('y', 0)
    .attr('width', BOX_W)
    .attr('height', BOX_H)
    .attr('fill', 'rgba(255,255,255,0.98)')
    .attr('stroke', '#dc2626')
    .attr('stroke-width', 2)
    .attr('rx', 6);

  // Header
  calloutBox.append('text')
    .attr('x', BOX_W / 2)
    .attr('y', 22)
    .attr('text-anchor', 'middle')
    .attr('class', 'callout-text')
    .attr('font-size', '13px')
    .attr('font-weight', '700')
    .attr('fill', '#dc2626')
    .text('European Contrast');

  // Switzerland
  calloutBox.append('text')
    .attr('x', BOX_W / 2)
    .attr('y', 46)
    .attr('text-anchor', 'middle')
    .attr('class', 'callout-text')
    .attr('font-size', '12px')
    .attr('fill', '#333')
    .html(`<tspan fill="#dc2626" font-weight="600">Switzerland:</tspan> ${chValue.toFixed(1)}%`);

  // Portugal
  calloutBox.append('text')
    .attr('x', BOX_W / 2)
    .attr('y', 66)
    .attr('text-anchor', 'middle')
    .attr('class', 'callout-text')
    .attr('font-size', '12px')
    .attr('fill', '#333')
    .html(`<tspan fill="#f59e0b" font-weight="600">Portugal:</tspan> ${ptValue.toFixed(1)}%`);

  // Difference indicator
  const diff = chValue - ptValue;
  calloutBox.append('text')
    .attr('x', BOX_W / 2)
    .attr('y', 88)
    .attr('text-anchor', 'middle')
    .attr('class', 'callout-text')
    .attr('font-size', '11px')
    .attr('fill', '#666')
    .text(`Difference: ${diff.toFixed(1)} percentage points`);

  calloutBox.transition()
    .duration(600)
    .delay(300)
    .style('opacity', 1);
}

// ============================================================================
// REGIONAL PANEL - improved styling and animation
// ============================================================================
function updateRegionalPanel(year) {
  const medians = getRegionalMedians(year);

  const barHeight = 18;
  const barSpacing = 5;
  const maxBars = Math.floor((panelHeight - 60) / (barHeight + barSpacing));
  const displayedMedians = medians.slice(0, maxBars);

  const maxBarWidth = panelWidth - 85;

  regionalBarsGroup.selectAll('*').remove();

  displayedMedians.forEach((d, i) => {
    const y = i * (barHeight + barSpacing);
    const barWidth = ((d.median - Y_AXIS_RANGE[0]) / (Y_AXIS_RANGE[1] - Y_AXIS_RANGE[0])) * maxBarWidth;

    const barGroup = regionalBarsGroup.append('g')
      .attr('transform', `translate(0, ${y})`);

    // Region label
    barGroup.append('text')
      .attr('x', 0)
      .attr('y', barHeight - 5)
      .attr('font-size', '11px')
      .attr('font-weight', '500')
      .attr('fill', '#444')
      .text(d.region.length > 18 ? d.region.substring(0, 16) + '...' : d.region);

    // Bar background
    barGroup.append('rect')
      .attr('x', 75)
      .attr('y', 3)
      .attr('width', maxBarWidth)
      .attr('height', barHeight - 6)
      .attr('fill', '#f0f0f0')
      .attr('rx', 3);

    // Colored bar
    barGroup.append('rect')
      .attr('x', 75)
      .attr('y', 3)
      .attr('width', 0)
      .attr('height', barHeight - 6)
      .attr('fill', divergingScale(d.median))
      .attr('rx', 3)
      .attr('filter', `url(#${filterId})`)
      .transition()
      .duration(700)
      .ease(d3.easeCubicOut)
      .delay(i * 50)
      .attr('width', barWidth);

    // Value label
    barGroup.append('text')
      .attr('x', 75 + barWidth + 8)
      .attr('y', barHeight - 5)
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('fill', divergingScale(d.median))
      .attr('opacity', 0)
      .text(`${d.median.toFixed(1)}%`)
      .transition()
      .duration(500)
      .delay(i * 50 + 400)
      .attr('opacity', 1);
  });
}

// ============================================================================
// ANIMATION CONTROLS
// ============================================================================
function togglePlay() {
  isPlaying = !isPlaying;
  playText.text(isPlaying ? 'Pause' : 'Play');

  if (isPlaying) {
    startAnimation();
  } else {
    stopAnimation();
  }
}

function startAnimation() {
  stopAnimation();
  animationTimer = setInterval(() => {
    currentFrame = (currentFrame + 1) % FRAMES.length;
    updateFrame(currentFrame);
  }, 3500); // Slightly longer for better viewing
}

function stopAnimation() {
  if (animationTimer) {
    clearInterval(animationTimer);
    animationTimer = null;
  }
}

function goToFrame(index) {
  currentFrame = index;
  updateFrame(currentFrame);
  if (!isPlaying) {
    isPlaying = true;
    playText.text('Pause');
    startAnimation();
  }
}

// ============================================================================
// TOOLTIP INTERACTION
// ============================================================================
countries
  .on('mouseover', function(event, d) {
    const iso3 = idToIso3.get(d.id);
    if (!iso3) return;

    const { valueByCountry } = frameData.get(FRAMES[currentFrame]);
    const value = valueByCountry.get(iso3);

    if (value !== undefined) {
      const name = COUNTRY_NAMES[iso3] || iso3;
      const color = divergingScale(value);
      tooltip
        .style('visibility', 'visible')
        .html(`
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
            <span style="display: inline-block; width: 12px; height: 12px; background: ${color}; border-radius: 50%; border: 1px solid #999;"></span>
            <strong style="color: #222;">${name}</strong>
          </div>
          <div style="color: #555;">${value.toFixed(1)}% female STEM graduates</div>
        `);
    }

    d3.select(this)
      .attr('stroke', '#333')
      .attr('stroke-width', 2);
  })
  .on('mousemove', function(event) {
    tooltip
      .style('top', (event.pageY - 12) + 'px')
      .style('left', (event.pageX + 14) + 'px');
  })
  .on('mouseout', function() {
    tooltip.style('visibility', 'hidden');
    d3.select(this)
      .attr('stroke', '#fff')
      .attr('stroke-width', 0.7);
  });

// ============================================================================
// RESPONSIVE RESIZE with debounce
// ============================================================================
let resizeTimeout;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    const newWidth = container.clientWidth;
    const newHeight = container.clientHeight;

    if (newWidth === containerWidth && newHeight === containerHeight) return;

    containerWidth = newWidth;
    containerHeight = newHeight;
    width = containerWidth - margin.left - margin.right;
    height = containerHeight - margin.top - margin.bottom;

    svg.attr('viewBox', `0 0 ${containerWidth} ${containerHeight}`);

    projection.fitSize([width, height], { type: 'FeatureCollection', features: countryFeatures });

    countries.attr('d', path);

    // Update title position
    titleGroup.attr('transform', `translate(${margin.left + width / 2}, 30)`);

    // Update legend position
    legendGroup.attr('transform', `translate(${margin.left + width - 200}, ${height + margin.top + 25})`);

    // Update controls position
    controlsGroup.attr('transform', `translate(${margin.left}, ${height + margin.top + 60})`);

    // Update panel position
    panelGroup.attr('transform', `translate(${width + margin.left + 10}, ${margin.top + 70})`);

    updateFrame(currentFrame);
  }, 200);
});

// ============================================================================
// START
// ============================================================================
// Initial render
updateFrame(0);
startAnimation();
