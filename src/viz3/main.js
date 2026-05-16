import * as d3 from 'd3';
import { loadData, getCountrySeries, COUNTRY_COLORS, COUNTRY_NAMES, REGIONS, Y_AXIS_RANGE } from '../data/parse.js';

// Configuration
const COUNTRIES_TO_SHOW = ['AUS', 'DEU', 'ISL', 'TUN', 'FIN', 'IND', 'USA'];
const YEAR_RANGE = [2000, 2025];
const ANIMATION_DURATION = 1500; // ms for line drawing

// State
let animationState = {
  isPlaying: false,
  progress: 0,
  startTime: null,
  pausedAt: null
};

let svg, xScale, yScale, xAxis, yAxis, width, height, margin;
let countryPaths = [];
let annotationGroup;

// Initialize visualization
async function init() {
  const data = await loadData();

  const container = document.getElementById('chart');
  container.innerHTML = '';

  // Dimensions
  margin = { top: 60, right: 180, bottom: 60, left: 60 };
  const containerRect = container.getBoundingClientRect();
  width = containerRect.width - margin.left - margin.right;
  height = containerRect.height - margin.top - margin.bottom;

  // Create SVG
  svg = d3.select('#chart')
    .append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom);

  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  // Title
  g.append('text')
    .attr('x', 0)
    .attr('y', -30)
    .attr('font-size', '24px')
    .attr('font-weight', 'bold')
    .attr('fill', '#333')
    .text('Female Graduation Percentage Trajectories (2000-2025)');

  g.append('text')
    .attr('x', 0)
    .attr('y', -10)
    .attr('font-size', '14px')
    .attr('fill', '#666')
    .text('Tertiary education graduation share, FGP indicator');

  // Scales
  xScale = d3.scaleLinear()
    .domain(YEAR_RANGE)
    .range([0, width]);

  yScale = d3.scaleLinear()
    .domain(Y_AXIS_RANGE)
    .range([height, 0]);

  // Grid lines
  g.selectAll('.grid-y')
    .data(yScale.ticks(7))
    .join('line')
    .attr('class', 'grid-y')
    .attr('x1', 0)
    .attr('x2', width)
    .attr('y1', d => yScale(d))
    .attr('y2', d => yScale(d))
    .attr('stroke', '#e0e0e0')
    .attr('stroke-dasharray', '3,3');

  g.selectAll('.grid-x')
    .data(xScale.ticks(5))
    .join('line')
    .attr('class', 'grid-x')
    .attr('x1', d => xScale(d))
    .attr('x2', d => xScale(d))
    .attr('y1', 0)
    .attr('y2', height)
    .attr('stroke', '#e0e0e0')
    .attr('stroke-dasharray', '3,3');

  // Axes
  xAxis = g.append('g')
    .attr('transform', `translate(0,${height})`)
    .call(d3.axisBottom(xScale).tickFormat(d3.format('d')));

  yAxis = g.append('g')
    .call(d3.axisLeft(yScale));

  // Axis labels
  g.append('text')
    .attr('x', width / 2)
    .attr('y', height + 45)
    .attr('text-anchor', 'middle')
    .attr('font-size', '14px')
    .attr('fill', '#555')
    .text('Year');

  g.append('text')
    .attr('transform', 'rotate(-90)')
    .attr('x', -height / 2)
    .attr('y', -45)
    .attr('text-anchor', 'middle')
    .attr('font-size', '14px')
    .attr('fill', '#555')
    .text('Female Graduation %');

  // Draw regional median bands (subtle background ribbons)
  drawRegionalBands(g, data.aggregates);

  // Prepare country paths
  COUNTRIES_TO_SHOW.forEach((code, index) => {
    const series = getCountrySeries(data.countries, code);
    if (series.length > 0) {
      countryPaths.push({
        code,
        name: COUNTRY_NAMES[code],
        color: COUNTRY_COLORS[code],
        data: series,
        isHero: code === 'AUS',
        index
      });
    }
  });

  // Sort: Australia (hero) first, then by index
  countryPaths.sort((a, b) => {
    if (a.isHero) return -1;
    if (b.isHero) return 1;
    return a.index - b.index;
  });

  // Create line generator (with gaps for missing data)
  const line = d3.line()
    .defined(d => d.value != null)
    .x(d => xScale(d.year))
    .y(d => yScale(d.value));

  // Country group
  const countryGroup = g.append('g').attr('class', 'countries');

  // Draw paths (initially hidden with stroke-dasharray)
  countryPaths.forEach(country => {
    const path = countryGroup.append('path')
      .datum(country.data)
      .attr('class', `country-line country-${country.code}`)
      .attr('fill', 'none')
      .attr('stroke', country.color)
      .attr('stroke-width', country.isHero ? 4 : 2.5)
      .attr('stroke-opacity', country.isHero ? 1 : 0.85)
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round')
      .attr('d', line)
      .attr('stroke-dasharray', '0,10000'); // Initially hidden

    // Store reference for animation
    country.pathElement = path;
    country.fullPath = line(country.data);

    // Add data points
    countryGroup.selectAll(`.point-${country.code}`)
      .data(country.data.filter(d => d.value != null))
      .join('circle')
      .attr('class', `point-${country.code}`)
      .attr('cx', d => xScale(d.year))
      .attr('cy', d => yScale(d.value))
      .attr('r', country.isHero ? 4 : 3)
      .attr('fill', country.color)
      .attr('opacity', 0); // Hidden initially

    country.pointsElement = countryGroup.selectAll(`.point-${country.code}`);
  });

  // Annotations group
  annotationGroup = g.append('g').attr('class', 'annotations');

  // Legend
  drawLegend(g);

  // Controls
  drawControls(g);

  // Start animation
  startAnimation();
}

// Draw regional median bands
function drawRegionalBands(g, aggregates) {
  const regionsToShow = [
    'SDG: Europe and Northern America',
    'SDG: Eastern and South-Eastern Asia',
    'SDG: Southern Asia'
  ];

  regionsToShow.forEach(regionKey => {
    const regionData = aggregates
      .filter(d => d.geoUnit === regionKey)
      .sort((a, b) => a.year - b.year);

    if (regionData.length < 2) return;

    // Create a subtle ribbon around the median
    const area = d3.area()
      .defined(d => d.value != null)
      .x(d => xScale(d.year))
      .y0(d => yScale(d.value - 3)) // Lower bound
      .y1(d => yScale(d.value + 3)); // Upper bound

    g.append('path')
      .datum(regionData)
      .attr('class', `region-band region-${regionKey.replace(/[^a-z0-9]/gi, '-')}`)
      .attr('fill', REGIONS[regionKey]?.color || '#ccc')
      .attr('fill-opacity', 0.08)
      .attr('stroke', 'none')
      .attr('d', area);
  });
}

// Draw legend
function drawLegend(g) {
  const legendGroup = g.append('g')
    .attr('class', 'legend')
    .attr('transform', `translate(${width + 20}, 0)`);

  countryPaths.forEach((country, i) => {
    const y = i * 28;

    // Color box
    legendGroup.append('rect')
      .attr('x', 0)
      .attr('y', y)
      .attr('width', 16)
      .attr('height', 16)
      .attr('rx', 3)
      .attr('fill', country.color)
      .attr('stroke', country.isHero ? '#333' : 'none')
      .attr('stroke-width', country.isHero ? 2 : 0);

    // Country name
    legendGroup.append('text')
      .attr('x', 24)
      .attr('y', y + 13)
      .attr('font-size', country.isHero ? '13px' : '12px')
      .attr('font-weight', country.isHero ? 'bold' : 'normal')
      .attr('fill', '#333')
      .text(country.name);

    // Hero badge for Australia
    if (country.isHero) {
      legendGroup.append('text')
        .attr('x', 140)
        .attr('y', y + 13)
        .attr('font-size', '10px')
        .attr('fill', '#E63946')
        .attr('font-weight', 'bold')
        .text('★ HERO');
    }
  });
}

// Draw controls
function drawControls(g) {
  const controlsGroup = g.append('g')
    .attr('class', 'controls')
    .attr('transform', `translate(${width - 200}, -45)`);

  // Play/Pause button
  const playButton = controlsGroup.append('g')
    .attr('class', 'play-button')
    .style('cursor', 'pointer')
    .on('click', togglePlayPause);

  playButton.append('rect')
    .attr('x', 0)
    .attr('y', 0)
    .attr('width', 40)
    .attr('height', 30)
    .attr('rx', 5)
    .attr('fill', '#f0f0f0')
    .attr('stroke', '#ccc')
    .attr('stroke-width', 1);

  playButton.append('text')
    .attr('class', 'play-icon')
    .attr('x', 20)
    .attr('y', 20)
    .attr('text-anchor', 'middle')
    .attr('font-size', '14px')
    .attr('fill', '#333')
    .text('▶');

  // Restart button
  const restartButton = controlsGroup.append('g')
    .attr('class', 'restart-button')
    .attr('transform', 'translate(50, 0)')
    .style('cursor', 'pointer')
    .on('click', restartAnimation);

  restartButton.append('rect')
    .attr('x', 0)
    .attr('y', 0)
    .attr('width', 40)
    .attr('height', 30)
    .attr('rx', 5)
    .attr('fill', '#f0f0f0')
    .attr('stroke', '#ccc')
    .attr('stroke-width', 1);

  restartButton.append('text')
    .attr('x', 20)
    .attr('y', 20)
    .attr('text-anchor', 'middle')
    .attr('font-size', '14px')
    .attr('fill', '#333')
    .text('↺');

  // Progress bar background
  controlsGroup.append('rect')
    .attr('class', 'progress-bg')
    .attr('x', 110)
    .attr('y', 12)
    .attr('width', 90)
    .attr('height', 6)
    .attr('rx', 3)
    .attr('fill', '#e0e0e0');

  // Progress bar fill
  controlsGroup.append('rect')
    .attr('class', 'progress-fill')
    .attr('x', 110)
    .attr('y', 12)
    .attr('width', 0)
    .attr('height', 6)
    .attr('rx', 3)
    .attr('fill', '#4CAF50');
}

// Animation functions
function startAnimation() {
  animationState.isPlaying = true;
  animationState.progress = 0;
  animationState.startTime = performance.now();
  animationState.pausedAt = null;

  // Update play button
  d3.select('.play-icon').text('⏸');

  // Clear existing annotations
  annotationGroup.selectAll('*').remove();

  requestAnimationFrame(animateFrame);
}

function togglePlayPause() {
  if (animationState.isPlaying) {
    animationState.isPlaying = false;
    animationState.pausedAt = performance.now();
    d3.select('.play-icon').text('▶');
  } else {
    if (animationState.pausedAt) {
      // Adjust start time to account for pause
      animationState.startTime += performance.now() - animationState.pausedAt;
    } else if (animationState.progress >= 1) {
      // Restart if finished
      animationState.startTime = performance.now();
      animationState.progress = 0;
      // Reset paths for restart
      countryPaths.forEach(country => {
        country.pathElement.attr('stroke-dasharray', '0,10000');
        country.pointsElement.attr('opacity', 0);
      });
      annotationGroup.selectAll('*').remove();
    }
    animationState.isPlaying = true;
    animationState.pausedAt = null;
    d3.select('.play-icon').text('⏸');
    requestAnimationFrame(animateFrame);
  }
}

function restartAnimation() {
  animationState.isPlaying = false;
  animationState.progress = 0;
  animationState.startTime = null;
  animationState.pausedAt = null;

  // Reset paths (hide with stroke-dasharray)
  countryPaths.forEach(country => {
    country.pathElement.attr('stroke-dasharray', '0,10000');
    country.pointsElement.attr('opacity', 0);
  });

  // Clear annotations
  annotationGroup.selectAll('*').remove();

  // Reset progress bar and play button
  d3.select('.progress-fill').attr('width', 0);
  d3.select('.play-icon').text('▶');

  // Start fresh
  setTimeout(() => {
    startAnimation();
  }, 100);
}

function animateFrame(timestamp) {
  if (!animationState.isPlaying) return;

  const elapsed = timestamp - animationState.startTime;
  animationState.progress = Math.min(elapsed / ANIMATION_DURATION, 1);

  // Update progress bar
  d3.select('.progress-fill')
    .attr('width', animationState.progress * 90);

  // Animate each path with stagger
  const totalStagger = 0.4; // 40% of animation for stagger effect
  const staggerDelay = countryPaths.length > 1 ? totalStagger / (countryPaths.length - 1) : 0;

  countryPaths.forEach((country, i) => {
    const countryProgress = Math.max(0, Math.min(1, (animationState.progress - i * staggerDelay) / (1 - totalStagger)));

    if (countryProgress > 0) {
      // Get path length and animate
      const node = country.pathElement.node();
      if (node) {
        const pathLength = node.getTotalLength() || 1000;
        const drawLength = pathLength * countryProgress;
        country.pathElement
          .attr('stroke-dasharray', `${drawLength},${pathLength}`)
          .attr('stroke-dashoffset', 0);
      }

      // Show points gradually
      const pointProgress = countryProgress * 1.5 - 0.3; // Points appear after line starts
      if (pointProgress > 0) {
        const visiblePoints = Math.floor(country.data.length * Math.min(pointProgress, 1));
        country.pointsElement.each(function(d, j) {
          d3.select(this).attr('opacity', j < visiblePoints ? 1 : 0);
        });
      }
    }
  });

  // Show annotations at specific progress points
  showAnnotations(animationState.progress);

  if (animationState.progress < 1) {
    requestAnimationFrame(animateFrame);
  } else {
    animationState.isPlaying = false;
    d3.select('.play-icon').text('↺'); // Show restart symbol
  }
}

// Show annotations at key moments
function showAnnotations(progress) {
  const annotations = [
    {
      trigger: 0.3,
      text: 'Tunisia above 50%',
      x: xScale(2018),
      y: yScale(52),
      color: COUNTRY_COLORS.TUN
    },
    {
      trigger: 0.5,
      text: 'Finland surprisingly low',
      x: xScale(2015),
      y: yScale(28),
      color: COUNTRY_COLORS.FIN
    },
    {
      trigger: 0.7,
      text: 'India passes Australia (~2013)',
      x: xScale(2014),
      y: yScale(45),
      color: COUNTRY_COLORS.IND
    },
    {
      trigger: 0.85,
      text: 'Australia: remarkably stable',
      x: xScale(2010),
      y: yScale(32),
      color: COUNTRY_COLORS.AUS
    }
  ];

  annotations.forEach(ann => {
    const existingId = `annotation-${String(ann.trigger).replace('.', '-')}`;
    const existing = annotationGroup.select(`#${existingId}`);

    if (progress >= ann.trigger && existing.empty()) {
      annotationGroup.append('g')
        .attr('id', existingId)
        .attr('opacity', 0)
        .transition()
        .duration(300)
        .attr('opacity', 1);

      const g = annotationGroup.select(`#${existingId}`);

      // Background for text
      const text = g.append('text')
        .attr('x', ann.x)
        .attr('y', ann.y - 10)
        .attr('text-anchor', 'middle')
        .attr('font-size', '12px')
        .attr('font-weight', 'bold')
        .attr('fill', ann.color)
        .text(ann.text);

      // Get text width for background
      const textWidth = text.node()?.getComputedTextLength() || 80;

      g.insert('rect', 'text')
        .attr('x', ann.x - textWidth/2 - 6)
        .attr('y', ann.y - 26)
        .attr('width', textWidth + 12)
        .attr('height', 20)
        .attr('rx', 4)
        .attr('fill', 'white')
        .attr('stroke', ann.color)
        .attr('stroke-width', 1)
        .attr('opacity', 0.9);

      // Arrow pointing
      g.append('path')
        .attr('d', `M${ann.x},${ann.y - 5}L${ann.x - 4},${ann.y - 12}L${ann.x + 4},${ann.y - 12}Z`)
        .attr('fill', ann.color);
    }
  });
}

// Initialize on load
init();
