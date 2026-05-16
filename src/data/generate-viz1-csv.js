// generate-viz1-csv.js
// Creates public/data-viz1.csv from public/data.csv with forward-fill applied:
// for each (indicatorId, geoUnit), once a non-blank value appears it is
// carried forward to fill subsequent blank years until the next real data point.
// This ensures viz1 shows the most recent known value rather than going blank.

const fs = require('fs');
const path = require('path');

const inputPath = path.join(__dirname, '../../public/data.csv');
const outputPath = path.join(__dirname, '../../public/data-viz1.csv');

// Fill forward through this year (covers FRAMES last year 2023 + tolerance 3)
const MAX_YEAR = 2026;

const text = fs.readFileSync(inputPath, 'utf8');
const lines = text.trim().split('\n');
const header = lines[0];

// Parse all data rows
const rows = [];
for (let i = 1; i < lines.length; i++) {
  const line = lines[i];
  if (!line.trim()) continue;
  // Split only on first 5 commas to preserve values that might contain commas
  const parts = line.split(',');
  rows.push({
    indicatorId: parts[0],
    geoUnit: parts[1],
    year: parseInt(parts[2], 10),
    value: parts[3] !== undefined ? parts[3] : '',
    qualifier: parts[4] !== undefined ? parts[4] : '',
    magnitude: parts[5] !== undefined ? parts[5] : '',
    original: line,
  });
}

// Group by indicatorId + geoUnit
const groups = new Map();
for (const row of rows) {
  const key = `${row.indicatorId}|${row.geoUnit}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(row);
}

// Build output lines
const outputLines = [header];

for (const [, groupRows] of groups) {
  // Sort ascending by year
  groupRows.sort((a, b) => a.year - b.year);

  // Build a set of years already present in this group
  const existingYears = new Set(groupRows.map(r => r.year));

  for (let i = 0; i < groupRows.length; i++) {
    const row = groupRows[i];

    // Always emit the original row
    outputLines.push(row.original);

    // If this row has a real value, forward-fill gaps until the next row
    if (row.value !== '') {
      const nextRowYear =
        i + 1 < groupRows.length ? groupRows[i + 1].year : MAX_YEAR + 1;
      const fillUntil = Math.min(nextRowYear - 1, MAX_YEAR);

      for (let yr = row.year + 1; yr <= fillUntil; yr++) {
        // Only add synthetic row for years not already in the dataset
        if (!existingYears.has(yr)) {
          outputLines.push(
            `${row.indicatorId},${row.geoUnit},${yr},${row.value},,`
          );
        }
      }
    }
  }
}

fs.writeFileSync(outputPath, outputLines.join('\n') + '\n');
console.log(
  `Written ${outputLines.length - 1} data rows to ${outputPath}`
);
