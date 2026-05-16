import * as d3 from 'd3';
import {
  loadData, getCrossSection, medianValue, COUNTRY_COLORS, COUNTRY_NAMES,
  WESTERN_EUROPE, ASIA, OCEANIA, Y_AXIS_RANGE
} from '../data/parse.js';

const CHART_MARGIN = { top: 60, right: 20, bottom: 60, left: 120 };
const PANEL_PADDING = 30;
const DOT_RADIUS = 6;
const HERO_DOT_RADIUS = 10;
const ROW_HEIGHT = 24;
const CONTRAIL_HEIGHT = 12;

// Region configuration
const REGIONS_CONFIG = [
  {
    id: 'europe',
    name: 'Western Europe',
    countries: WESTERN_EUROPE,
    color: '#457B9D',
    heroCountries: ['CHE', 'PRT', 'DEU', 'ITA', 'BGR', 'FRA', 'GBR', 'SWE'],
  },
  {
    id: 'asia',
    name: 'Asia',
    countries: ASIA,
    color: '#E9C46A',
    heroCountries: ['IND', 'JPN', 'KOR', 'IDN', 'PHL', 'THA', 'VNM'],
  },
  {
    id: 'oceania',
    name: 'Australia-Oceania',
    countries: OCEANIA,
    color: '#E63946',
    heroCountries: ['AUS', 'NZL', 'PNG'],
  }
];

let currentYear = 2023;
let isAnimating = false;
let allData = null;

// All data records per country, sorted by year (for dynamic historical contrail computation)
let countryAllRecords = new Map();

// Fixed country order for each region (sorted by latest-year value)
let regionCountryOrder = new Map();

// Initialize the visualization
async function init() {
  const { countries } = await loadData();
  allData = countries;

  // Pre-compute statistics for each country
  precomputeCountryStats();

  // Determine fixed country order based on latest-year values
  computeFixedCountryOrder();

  const svg = d3.select('#chart').append('svg');
  setupResponsiveChart(svg);

  // Add year control UI
  addYearControls();
}

// Pre-store all records per country, sorted ascending by year
function precomputeCountryStats() {
  const grouped = d3.group(allData, d => d.geoUnit);

  for (const [geoUnit, records] of grouped) {
    const sorted = records
      .filter(r => r.value != null)
      .sort((a, b) => a.year - b.year);
    if (sorted.length > 0) {
      countryAllRecords.set(geoUnit, sorted);
    }
  }
}

// Compute fixed country order: every country that ever has data, sorted by 2023 value (descending).
// Countries without 2023 data are placed at the bottom in their original list order.
function computeFixedCountryOrder() {
  const latestData = getCrossSection(allData, 2023, 3);
  const latestDataMap = new Map(latestData.map(d => [d.geoUnit, d.value]));

  for (const region of REGIONS_CONFIG) {
    // Include every country in the region that has ANY data across all years
    const regionCountries = region.countries
      .filter(geoUnit => countryAllRecords.has(geoUnit));

    // Sort: countries with 2023 data first (descending by value), then the rest
    regionCountries.sort((a, b) => {
      const aVal = latestDataMap.get(a);
      const bVal = latestDataMap.get(b);
      if (aVal != null && bVal != null) return bVal - aVal;
      if (aVal != null) return -1;
      if (bVal != null) return 1;
      return 0;
    });

    regionCountryOrder.set(region.id, regionCountries);
  }
}

// Setup responsive chart
function setupResponsiveChart(svg) {
  const container = document.getElementById('chart');
  const observer = new ResizeObserver(() => {
    const { width, height } = container.getBoundingClientRect();
    svg.attr('width', width).attr('height', height);
    drawVisualization(svg, width, height);
  });
  observer.observe(container);
}

// Add year controls for animation
function addYearControls() {
  const controls = d3.select('body').append('div')
    .attr('class', 'controls')
    .style('position', 'fixed')
    .style('bottom', '20px')
    .style('left', '50%')
    .style('transform', 'translateX(-50%)')
    .style('display', 'flex')
    .style('gap', '10px')
    .style('align-items', 'center')
    .style('background', 'white')
    .style('padding', '12px 20px')
    .style('border-radius', '8px')
    .style('box-shadow', '0 2px 10px rgba(0,0,0,0.1)')
    .style('font-family', 'system-ui, sans-serif');

  controls.append('button')
    .text('▶ Play 2000→2023')
    .style('padding', '8px 16px')
    .style('border', 'none')
    .style('background', '#E63946')
    .style('color', 'white')
    .style('border-radius', '4px')
    .style('cursor', 'pointer')
    .style('font-size', '14px')
    .on('click', () => {
      if (isAnimating) return;
      isAnimating = true;
      animateYears();
    });

  controls.append('span')
    .attr('class', 'year-label')
    .text(`Year: ${currentYear}`)
    .style('font-weight', 'bold')
    .style('font-size', '16px')
    .style('min-width', '100px')
    .style('text-align', 'center');

  controls.append('input')
    .attr('type', 'range')
    .attr('min', '2000')
    .attr('max', '2023')
    .attr('value', currentYear)
    .attr('step', '1')
    .style('width', '150px')
    .on('input', function() {
      if (isAnimating) return;
      currentYear = +this.value;
      d3.select('.year-label').text(`Year: ${currentYear}`);
      const svg = d3.select('#chart svg');
      const { width, height } = d3.select('#chart').node().getBoundingClientRect();
      drawVisualization(svg, width, height);
    });
}

// Animate through years
async function animateYears() {
  const startYear = 2000;
  const endYear = 2023;

  for (let year = startYear; year <= endYear; year++) {
    currentYear = year;
    d3.select('.year-label').text(`Year: ${currentYear}`);
    d3.select('input[type="range"]').property('value', currentYear);

    const svg = d3.select('#chart svg');
    const { width, height } = d3.select('#chart').node().getBoundingClientRect();
    drawVisualization(svg, width, height, true);

    await new Promise(resolve => setTimeout(resolve, 150));
  }

  isAnimating = false;
}

// Main draw function
function drawVisualization(svg, width, height, animate = false) {
  if (!allData) return;

  svg.selectAll('*').remove();

  const g = svg.append('g');

  // Calculate panel dimensions
  const panelWidth = (width - CHART_MARGIN.left - CHART_MARGIN.right - PANEL_PADDING * 2) / 3;
  const panelHeight = height - CHART_MARGIN.top - CHART_MARGIN.bottom - 80;

  // Shared x-scale for all panels
  const xScale = d3.scaleLinear()
    .domain(Y_AXIS_RANGE)
    .range([40, panelWidth - 40]);

  // Get cross-section data for current year
  const crossSection = getCrossSection(allData, currentYear, 3);
  const currentDataMap = new Map(crossSection.map(d => [d.geoUnit, d]));

  // Process data for each region with fixed country order
  const regionData = REGIONS_CONFIG.map(region => {
    const fixedOrder = regionCountryOrder.get(region.id) || [];

    // Map countries to their current values and historical contrail range
    const countriesWithData = fixedOrder.map(geoUnit => {
      const current = currentDataMap.get(geoUnit);
      const allRecords = countryAllRecords.get(geoUnit) || [];

      // Historical range: only values from years strictly before currentYear
      const historicalValues = allRecords
        .filter(r => r.year < currentYear)
        .map(r => r.value);

      return {
        geoUnit,
        name: COUNTRY_NAMES[geoUnit] || geoUnit,
        currentValue: current?.value,
        currentYear: current?.year,
        hasCurrentData: current != null,
        hasHistoricalData: historicalValues.length > 0,
        minValue: historicalValues.length > 0 ? d3.min(historicalValues) : null,
        maxValue: historicalValues.length > 0 ? d3.max(historicalValues) : null,
      };
    });
    // All countries in the fixed order are kept — no filter

    const values = countriesWithData
      .filter(d => d.hasCurrentData)
      .map(d => d.currentValue);
    const median = medianValue(values);

    return {
      ...region,
      countries: countriesWithData,
      median,
      count: countriesWithData.filter(d => d.hasCurrentData).length
    };
  });

  // Draw title
  g.append('text')
    .attr('x', width / 2)
    .attr('y', 30)
    .attr('text-anchor', 'middle')
    .style('font-family', 'system-ui, sans-serif')
    .style('font-size', '20px')
    .style('font-weight', 'bold')
    .text('Three Worlds: Female Employment Distribution by Region');

  // Draw subtitle
  g.append('text')
    .attr('x', width / 2)
    .attr('y', 52)
    .attr('text-anchor', 'middle')
    .style('font-family', 'system-ui, sans-serif')
    .style('font-size', '13px')
    .style('fill', '#666')
    .text('Share of women in employment (%), using data nearest to selected year (±3 years)');

  // Draw each panel
  const panels = g.selectAll('.panel')
    .data(regionData)
    .join('g')
    .attr('class', 'panel')
    .attr('transform', (d, i) => `translate(${CHART_MARGIN.left + i * (panelWidth + PANEL_PADDING)}, ${CHART_MARGIN.top})`);

  // Draw panel backgrounds
  panels.append('rect')
    .attr('width', panelWidth)
    .attr('height', panelHeight)
    .attr('fill', 'white')
    .attr('rx', 8)
    .attr('stroke', '#e0e0e0')
    .attr('stroke-width', 1);

  // Draw panel headers
  const headers = panels.append('g')
    .attr('class', 'header');

  headers.append('text')
    .attr('x', panelWidth / 2)
    .attr('y', -15)
    .attr('text-anchor', 'middle')
    .style('font-family', 'system-ui, sans-serif')
    .style('font-size', '15px')
    .style('font-weight', 'bold')
    .style('fill', d => d.color)
    .text(d => d.name);

  headers.append('text')
    .attr('x', panelWidth / 2)
    .attr('y', panelHeight + 25)
    .attr('text-anchor', 'middle')
    .style('font-family', 'system-ui, sans-serif')
    .style('font-size', '12px')
    .style('fill', '#666')
    .text(d => `n=${d.count} countries`);

  // Draw x-axis for each panel
  panels.each(function(d) {
    const panel = d3.select(this);

    // Axis line
    panel.append('line')
      .attr('x1', 30)
      .attr('y1', panelHeight - 30)
      .attr('x2', panelWidth - 30)
      .attr('y2', panelHeight - 30)
      .attr('stroke', '#ccc')
      .attr('stroke-width', 1);

    // Axis labels
    const xAxis = d3.axisBottom(xScale)
      .ticks(5)
      .tickFormat(d => d + '%');

    panel.append('g')
      .attr('transform', `translate(0, ${panelHeight - 25})`)
      .call(xAxis)
      .call(g => g.select('.domain').remove())
      .call(g => g.selectAll('.tick line').remove())
      .call(g => g.selectAll('.tick text')
        .style('font-family', 'system-ui, sans-serif')
        .style('font-size', '11px')
        .style('fill', '#666'));
  });

  // Draw median lines
  panels.each(function(d) {
    const panel = d3.select(this);

    if (d.median != null) {
      const medianX = xScale(d.median);

      // Median line
      panel.append('line')
        .attr('class', 'median-line')
        .attr('x1', medianX)
        .attr('y1', 40)
        .attr('x2', medianX)
        .attr('y2', panelHeight - 30)
        .attr('stroke', d.color)
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '5,3')
        .attr('opacity', 0.7);

      // Median label
      panel.append('text')
        .attr('class', 'median-label')
        .attr('x', medianX)
        .attr('y', 35)
        .attr('text-anchor', 'middle')
        .style('font-family', 'system-ui, sans-serif')
        .style('font-size', '11px')
        .style('font-weight', 'bold')
        .style('fill', d.color)
        .text(`Median: ${d.median.toFixed(1)}%`);
    }
  });

  // Draw country rows with contrails, labels, and dots
  panels.each(function(region) {
    const panel = d3.select(this);

    const rowTop = 50;
    const availableHeight = panelHeight - 90;

    region.countries.forEach((country, idx) => {
      const y = rowTop + idx * ROW_HEIGHT;

      // Country label (left side, right-aligned)
      panel.append('text')
        .attr('class', 'country-label')
        .attr('x', -10)
        .attr('y', y + 4)
        .attr('text-anchor', 'end')
        .style('font-family', 'system-ui, sans-serif')
        .style('font-size', '11px')
        .style('fill', '#333')
        .text(country.name);

      // Historical range contrail (translucent bar from min to max, only years < currentYear)
      if (country.hasHistoricalData) {
        const minX = xScale(country.minValue);
        const maxX = xScale(country.maxValue);
        const contrailWidth = Math.max(maxX - minX, 2); // Minimum 2px visibility

        panel.append('rect')
          .attr('class', 'contrail')
          .attr('x', minX)
          .attr('y', y - CONTRAIL_HEIGHT / 2)
          .attr('width', contrailWidth)
          .attr('height', CONTRAIL_HEIGHT)
          .attr('fill', region.color)
          .attr('opacity', 0.2)
          .attr('rx', 2);
      }

      // Current value dot — only shown when data exists within ±3 years of currentYear
      if (country.hasCurrentData) {
        const currentX = xScale(country.currentValue);
        const isHero = region.heroCountries.includes(country.geoUnit);
        const dotRadius = isHero ? HERO_DOT_RADIUS : DOT_RADIUS;

        panel.append('circle')
          .attr('class', 'dot')
          .datum(country)
          .attr('cx', currentX)
          .attr('cy', y)
          .attr('r', dotRadius)
          .attr('fill', () => {
            if (isHero && COUNTRY_COLORS[country.geoUnit]) {
              return COUNTRY_COLORS[country.geoUnit];
            }
            return region.color;
          })
          .attr('stroke', isHero ? 'white' : 'none')
          .attr('stroke-width', 2)
          .attr('opacity', 0.9)
          .style('cursor', 'pointer')
          .on('mouseover', function() {
            d3.select(this)
              .transition()
              .duration(150)
              .attr('r', dotRadius + 2)
              .attr('opacity', 1);
          })
          .on('mouseout', function() {
            d3.select(this)
              .transition()
              .duration(150)
              .attr('r', dotRadius)
              .attr('opacity', 0.9);
          });
      }
    });
  });

  // Add tooltip
  const tooltip = d3.select('body').selectAll('.tooltip').data([null]).join('div')
    .attr('class', 'tooltip')
    .style('position', 'absolute')
    .style('visibility', 'hidden')
    .style('background', 'rgba(255, 255, 255, 0.95)')
    .style('border', '1px solid #ddd')
    .style('padding', '8px 12px')
    .style('border-radius', '6px')
    .style('box-shadow', '0 2px 8px rgba(0,0,0,0.15)')
    .style('pointer-events', 'none')
    .style('font-family', 'system-ui, sans-serif')
    .style('font-size', '12px');

  // Add tooltip to all dots
  svg.selectAll('.dot')
    .on('mousemove', function(event, d) {
      tooltip
        .style('visibility', 'visible')
        .style('top', (event.pageY - 50) + 'px')
        .style('left', (event.pageX + 10) + 'px')
        .html(`
          <strong>${COUNTRY_NAMES[d.geoUnit] || d.geoUnit}</strong><br/>
          Female STEM graduates: <strong>${d.currentValue.toFixed(1)}%</strong><br/>
          Data year: ${d.currentYear}
        `);
    })
    .on('mouseout', function() {
      tooltip.style('visibility', 'hidden');
    });
}

// Start the visualization
init();
