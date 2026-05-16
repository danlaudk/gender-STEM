// Screenshot utility for visual review of the 3 visualizations.
// Usage: node scripts/screenshot.js [url] [output.png]
//   node scripts/screenshot.js                         # screenshot all 3 viz pages
//   node scripts/screenshot.js http://localhost:5173/viz1.html viz1.png

import { chromium } from 'playwright';

const VIZ_PAGES = [
  { url: 'http://localhost:5173/viz1.html', name: 'viz1' },
  { url: 'http://localhost:5173/viz2.html', name: 'viz2' },
  { url: 'http://localhost:5173/viz3.html', name: 'viz3' },
];

async function screenshotPage(browser, url, outputPath) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto(url, { waitUntil: 'networkidle' });

  // Check for console errors
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // Wait a moment for any async rendering
  await page.waitForTimeout(1000);

  await page.screenshot({ path: outputPath, fullPage: true, type: 'png' });

  const title = await page.title();
  await page.close();

  return { title, errors, path: outputPath };
}

async function main() {
  const browser = await chromium.launch();

  const targetUrl = process.argv[2];
  const targetOutput = process.argv[3];

  if (targetUrl) {
    const output = targetOutput || 'screenshot.png';
    const result = await screenshotPage(browser, targetUrl, output);
    console.log(`Screenshot: ${result.path} (${result.title})`);
    if (result.errors.length > 0) {
      console.error(`Console errors (${result.errors.length}):`);
      result.errors.forEach(e => console.error(`  - ${e}`));
    }
  } else {
    for (const viz of VIZ_PAGES) {
      const output = `${viz.name}-screenshot.png`;
      const result = await screenshotPage(browser, viz.url, output);
      console.log(`${viz.name}: ${result.path} (${result.title})`);
      if (result.errors.length > 0) {
        console.error(`  Errors (${result.errors.length}):`);
        result.errors.forEach(e => console.error(`    - ${e}`));
      }
    }
  }

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
