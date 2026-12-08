import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const screenshotDir = path.join(projectRoot, 'test-results', 'screenshots');
const BRAVE_EXECUTABLE = '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
const PORT = 4179;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function main() {
  await mkdir(screenshotDir, { recursive: true });

  const viteBin = path.join(projectRoot, 'node_modules', '.bin', 'vite');
  const server = spawn(
    viteBin,
    ['preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      cwd: projectRoot,
      stdio: 'ignore',
    }
  );

  const consoleErrors = [];
  const pageErrors = [];

  try {
    await waitForServer(BASE_URL);

    // 1. Verify downloadable PDF & Open Graph preview PNG assets return 200 & non-empty bytes
    const pdfRes = await fetch(`${BASE_URL}/EvalGate_AI_Pre_Seed_Overview_Deck.pdf`);
    if (!pdfRes.ok) {
      throw new Error(`Deck PDF returned status ${pdfRes.status}`);
    }
    const pdfBytes = await pdfRes.arrayBuffer();
    if (pdfBytes.byteLength < 10_000) {
      throw new Error(`Deck PDF unexpectedly small: ${pdfBytes.byteLength} bytes`);
    }

    const ogRes = await fetch(`${BASE_URL}/og-card.png`);
    if (!ogRes.ok) {
      throw new Error(`OG preview PNG returned status ${ogRes.status}`);
    }
    const ogBytes = await ogRes.arrayBuffer();
    if (ogBytes.byteLength < 10_000) {
      throw new Error(`OG preview PNG unexpectedly small: ${ogBytes.byteLength} bytes`);
    }

    const browser = await chromium.launch({
      executablePath: BRAVE_EXECUTABLE,
      headless: true,
      args: ['--no-first-run', '--no-default-browser-check', '--disable-gpu'],
    });

    // Desktop Verification (1440x900)
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);

    // Verify Open Graph & Twitter Card metadata, WCAG tokens, and Above-the-Fold Hero Summary KPIs
    const desktopBaselineChecks = await page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      const summaryRect = document.querySelector('.eg-gate-summary')?.getBoundingClientRect();
      const topbarRect = document.querySelector('.eg-topbar')?.getBoundingClientRect();
      const waterfallBar1Fill = document
        .querySelector('#unit-economics svg rect')
        ?.getAttribute('fill');
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '',
        ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '',
        twitterCard:
          document.querySelector('meta[name="twitter:card"]')?.getAttribute('content') || '',
        scrollPaddingTopPx: parseFloat(rootStyle.scrollPaddingTop || '0'),
        vermilionToken: rootStyle.getPropertyValue('--eg-vermilion').trim().toUpperCase(),
        borderStrongToken: rootStyle.getPropertyValue('--eg-border-strong').trim().toUpperCase(),
        waterfallBar1Fill: (waterfallBar1Fill || '').toUpperCase(),
        summaryTop: summaryRect ? summaryRect.top : -1,
        summaryBottom: summaryRect ? summaryRect.bottom : 9999,
        topbarBottom: topbarRect ? topbarRect.bottom : 0,
      };
    });

    if (desktopBaselineChecks.overflow) {
      throw new Error('Horizontal scrollbar overflow detected at 1440px desktop viewport!');
    }
    if (
      !desktopBaselineChecks.ogTitle ||
      desktopBaselineChecks.ogImage !== '/og-card.png' ||
      desktopBaselineChecks.twitterCard !== 'summary_large_image'
    ) {
      throw new Error(
        `Missing Open Graph / Twitter Card metadata: ${JSON.stringify(desktopBaselineChecks)}`
      );
    }
    if (desktopBaselineChecks.scrollPaddingTopPx < 72) {
      throw new Error(
        `Expected html scroll-padding-block-start >= 72px, got ${desktopBaselineChecks.scrollPaddingTopPx}px`
      );
    }
    if (
      desktopBaselineChecks.vermilionToken !== '#B91C1C' ||
      desktopBaselineChecks.borderStrongToken !== '#64748B' ||
      desktopBaselineChecks.waterfallBar1Fill !== '#B91C1C'
    ) {
      throw new Error(
        `WCAG AA color token mismatch: vermilion=${desktopBaselineChecks.vermilionToken}, borderStrong=${desktopBaselineChecks.borderStrongToken}, bar1=${desktopBaselineChecks.waterfallBar1Fill}`
      );
    }
    if (
      desktopBaselineChecks.summaryTop < desktopBaselineChecks.topbarBottom ||
      desktopBaselineChecks.summaryBottom > 900
    ) {
      throw new Error(
        `Expected .eg-gate-summary cost-cut KPIs visible above 900px fold at 1440x900; got top=${desktopBaselineChecks.summaryTop}, bottom=${desktopBaselineChecks.summaryBottom}`
      );
    }

    // Verify Skip Link moves focus to #hero-heading and keeps heading clear of sticky topbar (WCAG 2.4.11 AA)
    await page.keyboard.press('Tab');
    const skipFocused = await page.evaluate(() =>
      document.activeElement?.classList.contains('eg-skip-link')
    );
    if (!skipFocused) {
      throw new Error('Expected first Tab stop to focus .eg-skip-link.');
    }
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const afterSkip = await page.evaluate(() => {
      const el = document.activeElement;
      const topbar = document.querySelector('.eg-topbar')?.getBoundingClientRect();
      const rect = el?.getBoundingClientRect();
      return {
        id: el?.id || '',
        top: rect ? rect.top : -1,
        topbarBottom: topbar ? topbar.bottom : 0,
      };
    });
    if (afterSkip.id !== 'hero-heading' || afterSkip.top < afterSkip.topbarBottom - 2) {
      throw new Error(
        `Skip link focus obscured or wrong target: ${JSON.stringify(afterSkip)}`
      );
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(100);

    // Screenshot 1: Hero & Live Gateway Proxy Active
    await page.screenshot({
      path: path.join(screenshotDir, '01-hero-gateway-active.png'),
      fullPage: false,
    });

    // Toggle Direct API (No Gate), verify no 100.0% parity contradiction, and capture visual contrast
    await page.getByRole('button', { name: 'Direct API (No Gate)' }).click();
    const directParityText = await page.locator('.eg-gate-summary').textContent();
    if (!directParityText?.includes('Unverified (0 Evals)') || directParityText.includes('100.0%')) {
      throw new Error(`Direct API mode still shows false rubric parity: ${directParityText}`);
    }
    await page.screenshot({
      path: path.join(screenshotDir, '02-hero-direct-unprotected.png'),
      fullPage: false,
    });
    // Restore EvalGate Proxy
    await page.getByRole('button', { name: 'EvalGate Proxy' }).click();

    // Scroll to Unit Economics Waterfall and capture
    await page.locator('#unit-economics').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({
      path: path.join(screenshotDir, '03-unit-economics-waterfall.png'),
      fullPage: false,
    });

    // Scroll directly to 8-Quarter SVG Chart in 24-Month Investor Return Engine, select PE Portfolio Wedge, and capture
    await page
      .locator('#investor-returns')
      .getByRole('button', { name: /PE Portfolio Wedge/i })
      .click();
    await page.locator('#investor-returns svg').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({
      path: path.join(screenshotDir, '04-investor-returns-24mo.png'),
      fullPage: false,
    });

    // Capture Founder & $500K Pre-Seed Round section
    await page.locator('#round').scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({
      path: path.join(screenshotDir, '09-founder-round.png'),
      fullPage: false,
    });

    // Scroll to Distribution Tabs, activate PE Operating Partners tab, and capture
    await page.locator('#distribution').scrollIntoViewIfNeeded();
    await page.getByRole('tab', { name: /Private Equity Operating Partners/i }).click();
    await page.waitForTimeout(200);
    await page.screenshot({
      path: path.join(screenshotDir, '05-pe-distribution-simulator.png'),
      fullPage: false,
    });

    // Open Native Data Room Modal Dialog, verify >=16px input font-size, in-dialog top-layer status, Esc & backdrop light-dismiss
    await page.getByRole('button', { name: 'Request Data Room' }).click();
    await page.waitForTimeout(200);
    const dialogChecks = await page.evaluate(() => {
      const dialog = document.querySelector('dialog.eg-dialog[open]');
      const input = dialog?.querySelector('.eg-input');
      return {
        open: Boolean(dialog),
        focusedName: document.activeElement?.getAttribute('name') || '',
        inputFontSizePx: input ? parseFloat(getComputedStyle(input).fontSize) : 0,
      };
    });
    if (!dialogChecks.open) {
      throw new Error('Expected native <dialog> modal to be open.');
    }
    if (dialogChecks.focusedName !== 'investorName') {
      throw new Error(
        `Expected initial dialog focus on investorName input, got "${dialogChecks.focusedName}"`
      );
    }
    if (dialogChecks.inputFontSizePx < 16) {
      throw new Error(
        `Expected dialog .eg-input font-size >= 16px to prevent iOS Safari zoom, got ${dialogChecks.inputFontSizePx}px`
      );
    }

    await page.screenshot({
      path: path.join(screenshotDir, '06-data-room-dialog.png'),
      fullPage: false,
    });

    // Click Copy Intro Memo inside modal and verify status stays inside <dialog> (no .eg-toast behind backdrop)
    await page.locator('dialog.eg-dialog').getByRole('button', { name: 'Copy Intro Memo' }).click();
    await page.waitForTimeout(100);
    const modalFeedbackCheck = await page.evaluate(() => ({
      inDialogStatusCount: document.querySelectorAll('dialog.eg-dialog [role="status"]').length,
      inertToastCount: document.querySelectorAll('.eg-toast').length,
    }));
    if (modalFeedbackCheck.inDialogStatusCount < 1 || modalFeedbackCheck.inertToastCount > 0) {
      throw new Error(
        `Modal feedback leaked outside <dialog>: ${JSON.stringify(modalFeedbackCheck)}`
      );
    }

    await page.keyboard.press('Escape');
    if ((await page.locator('dialog.eg-dialog[open]').count()) !== 0) {
      throw new Error('Expected Escape key to dismiss native <dialog> modal.');
    }

    // Verify backdrop light-dismiss closes native <dialog> and stale status was reset on reopen
    await page.getByRole('button', { name: 'Request Data Room' }).click();
    await page.waitForTimeout(150);
    const staleStatusOnReopen = await page
      .locator('dialog.eg-dialog [role="status"]')
      .count();
    if (staleStatusOnReopen !== 0) {
      throw new Error('Expected reopening <dialog> to clear stale submission status banner.');
    }
    await page.mouse.click(20, 20);
    await page.waitForTimeout(150);
    if ((await page.locator('dialog.eg-dialog[open]').count()) !== 0) {
      throw new Error('Expected clicking outside backdrop to light-dismiss native <dialog>.');
    }

    // Deep-Link Regression Test: ?scenario=conservative and ?pe=4
    await page.goto(`${BASE_URL}/?scenario=conservative`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(200);
    const conservativeDeepLink = await page.evaluate(() => {
      const topNavReturns = document.querySelector('a[href="#investor-returns"]')?.textContent || '';
      const consPressed = document
        .querySelector('.eg-scenario-btn')
        ?.getAttribute('aria-pressed');
      return { topNavReturns, consPressed };
    });
    if (
      conservativeDeepLink.consPressed !== 'true' ||
      !conservativeDeepLink.topNavReturns.includes('5.4x')
    ) {
      throw new Error(
        `?scenario=conservative failed to load Conservative Floor preset values: ${JSON.stringify(conservativeDeepLink)}`
      );
    }

    await page.goto(`${BASE_URL}/?pe=4`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(200);
    const customCoercionCheck = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.eg-scenario-btn')).map((b) =>
        b.getAttribute('aria-pressed')
      )
    );
    if (customCoercionCheck.some((v) => v === 'true')) {
      throw new Error(
        `Expected ?pe=4 without scenario= to coerce scenario to custom (all presets aria-pressed=false), got ${JSON.stringify(customCoercionCheck)}`
      );
    }

    // Adversarial Stress Test 1: Extreme SVG label density (?spend=250000&routine=85&loop=35&linkAcv=1&pe=5&ndr=160&mult=18)
    await page.goto(
      `${BASE_URL}/?spend=250000&routine=85&loop=35&linkAcv=1&pe=5&ndr=160&mult=18`,
      { waitUntil: 'domcontentloaded' }
    );
    await page.waitForTimeout(250);
    const checkSvgOverlaps = async (targetPage, selector) =>
      targetPage.evaluate((sel) => {
        const svg = document.querySelector(sel);
        if (!svg) return ['missing svg'];
        const texts = Array.from(svg.querySelectorAll('text')).map((t) => ({
          text: t.textContent || '',
          rect: t.getBoundingClientRect(),
        }));
        const overlaps = [];
        for (let i = 0; i < texts.length; i++) {
          for (let j = i + 1; j < texts.length; j++) {
            const a = texts[i].rect;
            const b = texts[j].rect;
            if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
              overlaps.push(`${texts[i].text} <-> ${texts[j].text}`);
            }
          }
        }
        return overlaps;
      }, selector);

    const returnsOverlapsDesktop = await checkSvgOverlaps(page, '#investor-returns svg');
    if (returnsOverlapsDesktop.length > 0) {
      throw new Error(`8-quarter SVG text overlap at 1440px: ${returnsOverlapsDesktop.join(', ')}`);
    }
    await page.locator('#investor-returns svg').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(screenshotDir, '10-extreme-arr-stress.png'),
      fullPage: false,
    });

    // Adversarial Stress Test 2: High spend + low routine waterfall fee band & Direct API code clipping
    await page.goto(`${BASE_URL}/?gate=0&spend=250000&routine=40&loop=0`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForTimeout(250);
    const waterfallOverlaps = await checkSvgOverlaps(page, '#unit-economics svg');
    if (waterfallOverlaps.length > 0) {
      throw new Error(`Waterfall SVG text overlap: ${waterfallOverlaps.join(', ')}`);
    }
    const heroStress = await page.evaluate(() => {
      const codeLine = document.querySelector('.eg-code-line');
      const traceTags = Array.from(document.querySelectorAll('.eg-trace-row')).map(
        (el) => el.tagName
      );
      return {
        codeClipped: codeLine ? codeLine.scrollWidth > codeLine.clientWidth + 1 : true,
        allTraceButtons: traceTags.length === 4 && traceTags.every((t) => t === 'BUTTON'),
      };
    });
    if (heroStress.codeClipped) {
      throw new Error('Hero Direct API code snippet clipped horizontally!');
    }
    if (!heroStress.allTraceButtons) {
      throw new Error('Expected all 4 hero trace rows to be semantic <button> elements.');
    }

    // Adversarial Stress Test 3: Stake curve visibly shifts when checkSize changes
    await page.goto(`${BASE_URL}/?check=500000`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(150);
    const pts500 = await page.locator('#investor-returns svg polyline').getAttribute('points');
    await page.goto(`${BASE_URL}/?check=100000`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(150);
    const pts100 = await page.locator('#investor-returns svg polyline').getAttribute('points');
    if (!pts500 || !pts100 || pts500 === pts100) {
      throw new Error('Expected 8-quarter SVG Stake polyline to move when checkSize changes!');
    }

    // Mobile Responsive Verification (375x812): Zero overflow, Zero SVG letterboxing, >=8.5px legible SVG text
    const mobileContext = await browser.newContext({
      viewport: { width: 375, height: 812 },
      deviceScaleFactor: 2,
    });
    const mobilePage = await mobileContext.newPage();
    mobilePage.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`mobile: ${msg.text()}`);
    });
    mobilePage.on('pageerror', (err) => {
      pageErrors.push(`mobile: ${String(err)}`);
    });

    await mobilePage.goto(`${BASE_URL}/?scenario=base&check=250000`, {
      waitUntil: 'domcontentloaded',
    });
    await mobilePage.waitForTimeout(400);
    const mobileAudit = await mobilePage.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      const svgs = [
        '.eg-flow-diagram svg',
        '#unit-economics svg',
        '#investor-returns svg',
      ].map((sel) => {
        const el = document.querySelector(sel);
        if (!el) return { sel, missing: true };
        const vb = (el.getAttribute('viewBox') || '').split(/\s+/).map(Number);
        const rect = el.getBoundingClientRect();
        const expectedHeight = vb[2] > 0 ? (rect.width * vb[3]) / vb[2] : rect.height;
        const letterboxDeltaPx = Math.abs(rect.height - expectedHeight);
        const minTextHeightPx = Math.min(
          ...Array.from(el.querySelectorAll('text')).map((t) => t.getBoundingClientRect().height)
        );
        return {
          sel,
          hasFixedHeightAttr: el.hasAttribute('height'),
          letterboxDeltaPx,
          minTextHeightPx,
        };
      });
      return {
        overflow,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        svgs,
      };
    });

    if (mobileAudit.overflow) {
      throw new Error(
        `Horizontal overflow detected on 375px mobile viewport: scrollWidth=${mobileAudit.scrollWidth}, innerWidth=${mobileAudit.innerWidth}`
      );
    }
    for (const s of mobileAudit.svgs) {
      if (s.missing || s.hasFixedHeightAttr || s.letterboxDeltaPx > 2.5) {
        throw new Error(`Mobile SVG letterboxing detected: ${JSON.stringify(s)}`);
      }
      if (s.minTextHeightPx < 8.0) {
        throw new Error(
          `Mobile SVG text too small (<8px) on 375px viewport: ${JSON.stringify(s)}`
        );
      }
    }

    await mobilePage.screenshot({
      path: path.join(screenshotDir, '07-mobile-375px-hero.png'),
      fullPage: false,
    });

    await mobilePage.locator('.eg-table-region').scrollIntoViewIfNeeded();
    await mobilePage.waitForTimeout(200);
    await mobilePage.screenshot({
      path: path.join(screenshotDir, '08-mobile-375px-returns.png'),
      fullPage: false,
    });

    // Verify 375px extreme SVG label density has zero overlaps across ALL 3 SVGs
    await mobilePage.goto(
      `${BASE_URL}/?spend=250000&routine=85&loop=35&linkAcv=1&pe=5&ndr=160&mult=18`,
      { waitUntil: 'domcontentloaded' }
    );
    await mobilePage.waitForTimeout(250);
    for (const sel of ['.eg-flow-diagram svg', '#unit-economics svg', '#investor-returns svg']) {
      const mobileOverlaps = await checkSvgOverlaps(mobilePage, sel);
      if (mobileOverlaps.length > 0) {
        throw new Error(`Mobile 375px SVG overlap in ${sel}: ${mobileOverlaps.join(', ')}`);
      }
    }

    // Verify 320px ultra-small mobile viewport has zero horizontal overflow
    await mobilePage.setViewportSize({ width: 320, height: 680 });
    await mobilePage.waitForTimeout(200);
    const smallMobileOverflow = await mobilePage.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    if (smallMobileOverflow.overflow) {
      throw new Error(
        `Horizontal overflow detected on 320px mobile viewport: scrollWidth=${smallMobileOverflow.scrollWidth}, innerWidth=${smallMobileOverflow.innerWidth}`
      );
    }

    // Comprehensive DOM Accessibility & WCAG 2.5.8 Target-Size (>=24x24px) Audit
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(200);
    const a11yAudit = await page.evaluate(() => {
      const issues = [];
      document.querySelectorAll('img').forEach((img, idx) => {
        if (!img.hasAttribute('alt')) issues.push(`img[${idx}] missing alt`);
      });
      document.querySelectorAll('div[aria-label], span[aria-label]').forEach((el) => {
        if (!el.hasAttribute('role')) {
          issues.push(
            `Prohibited aria-label="${el.getAttribute('aria-label')}" on roleless <${el.tagName.toLowerCase()}>`
          );
        }
      });
      document.querySelectorAll('button').forEach((btn, idx) => {
        const name = (btn.textContent || '').trim() || btn.getAttribute('aria-label') || '';
        if (!name) issues.push(`button[${idx}] has empty accessible name`);
      });
      document.querySelectorAll('input, select, textarea').forEach((ctrl, idx) => {
        const id = ctrl.getAttribute('id');
        const hasForLabel = id
          ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`))
          : false;
        const hasWrapLabel = Boolean(ctrl.closest('label'));
        const hasAriaLabel = Boolean(
          ctrl.getAttribute('aria-label') || ctrl.getAttribute('aria-labelledby')
        );
        if (!hasForLabel && !hasWrapLabel && !hasAriaLabel) {
          issues.push(
            `form control[${idx}] (${ctrl.tagName} name=${ctrl.getAttribute('name')}) missing label`
          );
        }
      });
      document
        .querySelectorAll('a[href], button, input, select, textarea')
        .forEach((ctrl) => {
          if (ctrl.classList.contains('eg-skip-link')) return;
          if (ctrl.closest('dialog:not([open])') || ctrl.closest('[hidden]')) return;
          const style = getComputedStyle(ctrl);
          if (style.display === 'none' || style.visibility === 'hidden') return;
          const r = ctrl.getBoundingClientRect();
          if (r.width < 23.5 || r.height < 23.5) {
            issues.push(
              `WCAG 2.5.8 target <24x24px: <${ctrl.tagName.toLowerCase()}> "${(
                ctrl.textContent ||
                ctrl.getAttribute('name') ||
                ''
              )
                .trim()
                .slice(0, 32)}" (${r.width.toFixed(1)}x${r.height.toFixed(1)})`
            );
          }
        });
      return issues;
    });

    if (a11yAudit.length > 0) {
      throw new Error(`Accessibility audit issues found:\n${a11yAudit.join('\n')}`);
    }

    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `Browser runtime errors detected:\nConsole: ${consoleErrors.join('; ')}\nPageErrors: ${pageErrors.join('; ')}`
      );
    }

    await browser.close();
    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          pdfBytes: pdfBytes.byteLength,
          ogCardBytes: ogBytes.byteLength,
          consoleErrors: 0,
          pageErrors: 0,
          desktopOverflow: false,
          mobileOverflow: false,
          a11yIssues: 0,
          screenshotsSavedTo: screenshotDir,
        },
        null,
        2
      )
    );
  } finally {
    server.kill('SIGKILL');
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
