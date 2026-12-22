#!/usr/bin/env node
/**
 * Browser checks for the portfolio. Start the site first (`pnpm dev` or
 * `pnpm preview`), then run `pnpm qa`. Uses installed Google Chrome.
 */
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const projects = JSON.parse(await readFile(path.join(root, 'src/data/projects.json'), 'utf8'));
const titles = new Set(projects.map((project) => project.title));
const checks = [];
let failed = 0;

function check(condition, message) {
  if (condition) {
    checks.push(`  ✓ ${message}`);
  } else {
    failed += 1;
    checks.push(`  ✗ ${message}`);
  }
}

function watch(page, label, errors) {
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${label} console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`${label} pageerror: ${error.message}`));
  page.on('requestfailed', (request) =>
    errors.push(`${label} requestfailed: ${request.url()} (${request.failure()?.errorText})`),
  );
}

async function load(page, hash = '/') {
  await page.goto(`${BASE}/#${hash}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(650);
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(window.innerHeight * 0.7)) {
      window.scrollTo(0, y);
      await delay(85);
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await delay(550);
    await delay(250);
  });
  await page.waitForTimeout(650);
}

async function noOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function imageReport(page) {
  return page.evaluate(() =>
    Array.from(document.images).map((image) => ({
      src: image.getAttribute('src'),
      loaded: image.complete && image.naturalWidth > 0,
    })),
  );
}

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome', headless: true });

// ───────────────────────── Desktop ─────────────────────────
{
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  watch(page, 'desktop', errors);
  await load(page, '/');

  console.log('Home · desktop');
  check((await page.locator('h1').innerText()).includes('Carson'), 'hero displays Carson');
  check(await noOverflow(page), 'no horizontal overflow at 1440px');
  check((await page.locator('.neural-orb').boundingBox())?.width > 300, 'interactive neural canvas has real size');
  check((await page.locator('.work-card').count()) === 6, 'six featured works on the home page');
  check((await page.locator('.site-header .brand').count()) === 1, 'header brand is present');

  const beforeScroll = await page.locator('.reveal:not(.is-visible)').count();
  await scrollThrough(page);
  await page.waitForTimeout(250);
  const hiddenAfterScroll = await page.locator('.reveal:not(.is-visible)').count();
  check(hiddenAfterScroll === 0, `all reveal-on-scroll elements become visible (${beforeScroll} pending → ${hiddenAfterScroll})`);
  const homeImages = await imageReport(page);
  check(homeImages.length > 0 && homeImages.every((image) => image.loaded), `all ${homeImages.length} home images load`);
  check((await page.locator('.stat__value').allInnerTexts()).join(' ').includes('93'), 'count-up stats include 93');
  check((await page.locator('#contact a[href^="mailto:"]').count()) >= 1, 'contact section exposes an email link');
  check((await page.locator('.site-footer').count()) === 1, 'footer is present');

  // Hero orb pointer response should not throw.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  const orb = page.locator('.neural-orb');
  const box = await orb.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.45);
    await page.mouse.down();
    await page.mouse.up();
  }
  await page.waitForTimeout(200);
  check(errors.length === 0, 'home has no console or request errors');

  // Navigate to project index via hero CTA.
  await page.locator('.hero__actions a.btn--primary').click();
  await page.waitForTimeout(750);
  check(page.url().endsWith('#/projects'), 'hero primary CTA opens the project index');
  check(await noOverflow(page), 'project index has no horizontal overflow at 1440px');
  check((await page.locator('.project-card').count()) === 12, 'first batch renders 12 project cards');
  check((await page.locator('.ledger-table tbody tr').count()) === 31, 'repository ledger lists all 31 repositories');

  console.log('Project index · desktop');
  const categorySum = await page.locator('.category-pill .mono').allInnerTexts();
  check(
    categorySum.slice(1).map(Number).reduce((sum, value) => sum + value, 0) === 93,
    'category counts add up to 93',
  );

  // Load every project and confirm the title set matches the data file exactly.
  let guard = 0;
  while ((await page.locator('.load-more__button').count()) > 0 && guard < 12) {
    await page.locator('.load-more__button').click();
    await page.waitForTimeout(150);
    guard += 1;
  }
  const shownTitles = await page.locator('.project-card h3').allInnerTexts();
  check(shownTitles.length === 93, 'loading more reveals all 93 project cards');
  check(
    shownTitles.every((title) => titles.has(title.trim())) &&
      new Set(shownTitles.map((title) => title.trim())).size === titles.size,
    'rendered title set matches the 93-project catalogue exactly',
  );
  check((await page.locator('.load-more__end').count()) === 1, 'end-of-index notice appears after the last batch');

  // Filters, repo selection, search, empty state.
  await page.locator('.category-pill', { hasText: 'Robotics' }).click();
  await page.waitForTimeout(450);
  check((await page.locator('.project-card').count()) === 6, 'Robotics filter returns 6 projects');
  await page.locator('.clear-filters').click();
  await page.waitForTimeout(250);
  await page.locator('#project-search').fill('tamagotchi');
  await page.waitForTimeout(600);
  check(
    (await page.locator('.project-card').count()) === 1 &&
      (await page.locator('.project-card h3').first().innerText()) === 'Tamagotchi — Handheld Virtual Pet',
    'search finds the Tamagotchi project',
  );
  check(page.url().includes('q=tamagotchi'), 'search term is reflected in the shareable URL');
  await page.locator('.clear-filters').click();
  await page.waitForTimeout(250);
  await page.locator('select[aria-label="Filter by origin"]').selectOption('fork');
  await page.waitForTimeout(450);
  check((await page.locator('.project-card').count()) === 8, 'origin filter shows exactly 8 forks');
  check((await page.locator('.project-card__origin.is-fork').count()) === 8, 'every result in the fork filter is labelled Fork');
  await page.locator('.clear-filters').click();
  await page.waitForTimeout(300);
  await page.locator('.repo-filter-button', { hasText: /^Machine-Learning$/ }).click();
  await page.waitForTimeout(750);
  check(page.url().includes('repo=Machine-Learning'), 'ledger repository button filters the index');
  check(
    (await page.locator('.results-bar').innerText()).replace(/\s+/g, ' ').includes('Showing 12 of 35'),
    'Machine-Learning filter reports 35 projects',
  );
  await page.locator('#project-search').fill('tamagotchi');
  await page.waitForTimeout(500);
  check((await page.locator('.empty-state').count()) === 1, 'contradictory filters show a designed empty state');
  await page.locator('.empty-state button').click();
  await page.waitForTimeout(350);
  check((await page.locator('.project-card').count()) === 12, 'empty-state reset restores the full index');

  // Keyboard shortcut and drawer lifecycle.
  await page.keyboard.press('/');
  check(await page.locator('#project-search').evaluate((element) => element === document.activeElement), 'pressing / focuses the search field');
  await page.keyboard.type('sheafscope');
  await page.waitForTimeout(550);
  check((await page.locator('.project-card').count()) === 1, 'search for sheafscope returns one project');
  await page.locator('.clear-filters').click();
  await page.waitForTimeout(300);

  await page.locator('.project-card').first().click();
  await page.waitForTimeout(550);
  check((await page.locator('[role="dialog"]').count()) === 1, 'project card opens a modal dialog drawer');
  check((await page.locator('#drawer-title').count()) === 1, 'drawer has an accessible title');
  const sourceHref = await page.locator('.project-drawer__actions a.btn--primary').getAttribute('href');
  check(!!sourceHref && sourceHref.startsWith('https://github.com/dev1virtuoso/'), 'drawer primary action links back to GitHub source');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(450);
  check((await page.locator('[role="dialog"]').count()) === 0, 'Escape closes the project drawer');
  check(await page.evaluate(() => document.body.style.overflow === ''), 'body scroll is restored after closing the drawer');

  // Closing a drawer after scrolling should leave the index where it was.
  await page.locator('.load-more__button').click();
  await page.waitForTimeout(250);
  await page.locator('.project-card').nth(15).scrollIntoViewIfNeeded();
  const beforeDrawer = await page.evaluate(() => window.scrollY);
  await page.locator('.project-card').nth(15).click();
  await page.waitForTimeout(450);
  await page.locator('.project-drawer__close').click();
  await page.waitForTimeout(500);
  const afterDrawer = await page.evaluate(() => window.scrollY);
  check(Math.abs(beforeDrawer - afterDrawer) < 12, `closing a drawer preserves index scroll position (${beforeDrawer} → ${afterDrawer})`);

  // Surprise me opens a valid project.
  await page.locator('.surprise-btn').click();
  await page.waitForTimeout(500);
  const surpriseId = page.url().split('/projects/')[1]?.split('?')[0];
  check(!!surpriseId && projects.some((project) => project.id === surpriseId), 'Surprise me opens a valid deep-linked project');
  await page.locator('.project-drawer__close').click();
  await page.waitForTimeout(350);

  // Header link back to a home section from the index.
  await page.locator('.desktop-nav button', { hasText: 'About' }).click();
  await page.waitForTimeout(900);
  check(page.url().endsWith('#/'), 'About header link returns to the home route');
  check((await page.evaluate(() => window.scrollY)) > 800, 'About header link scrolls to the about section');

  // Entering the index from a scrolled page must start at its top.
  await page.locator('.desktop-nav a', { hasText: 'Projects' }).click();
  await page.waitForTimeout(650);
  check((await page.evaluate(() => window.scrollY)) < 60, 'entering the project index from a scrolled page starts at the top');
  await page.locator('.site-header .brand').click();
  await page.waitForTimeout(650);

  // Theme toggle persists.
  await page.locator('.header-tools .icon-button--square').first().click();
  await page.waitForTimeout(350);
  check((await page.locator('html').getAttribute('data-theme')) === 'light', 'theme toggle switches to light');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(450);
  check((await page.locator('html').getAttribute('data-theme')) === 'light', 'light theme persists across reloads');
  await page.locator('.header-tools .icon-button--square').first().click();
  await page.waitForTimeout(300);

  // Language toggle persists and localises project content.
  await load(page, '/projects');
  await page.locator('.header-tools .icon-button', { hasText: '繁中' }).click();
  await page.waitForTimeout(500);
  check((await page.locator('html').getAttribute('lang')) === 'zh-Hant', 'language toggle sets html lang to zh-Hant');
  const zhFirstCard = await page.locator('.project-card').first().innerText();
  check(/[\u4e00-\u9fff]/.test(zhFirstCard), 'project cards switch to Traditional Chinese');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  check((await page.locator('html').getAttribute('lang')) === 'zh-Hant', 'Traditional Chinese persists across reloads');
  await page.locator('.header-tools .icon-button', { hasText: 'EN' }).click();
  await page.waitForTimeout(450);
  check((await page.locator('html').getAttribute('lang')) === 'en', 'language toggle switches back to English');

  check(errors.length === 0, `desktop flow has no console/request errors${errors.length ? `: ${errors.slice(0, 2).join(' | ')}` : ''}`);
  await context.close();
}

// ───────────────────────── Mobile ─────────────────────────
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  watch(page, 'mobile', errors);
  await load(page, '/');
  console.log('Home · mobile 390px');
  check(await noOverflow(page), 'mobile home has no horizontal overflow');
  check((await page.locator('.hero__actions .btn').count()) === 2, 'mobile hero keeps both calls to action');
  await scrollThrough(page);
  const mobileImages = await imageReport(page);
  check(mobileImages.length > 0 && mobileImages.every((image) => image.loaded), `all ${mobileImages.length} mobile home images load`);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(350);
  await page.locator('.menu-toggle').click();
  await page.waitForTimeout(350);
  check((await page.locator('#mobile-menu').getAttribute('class'))?.includes('is-open'), 'mobile menu opens');
  await page.locator('#mobile-menu a[href="#/projects"]').click();
  await page.waitForTimeout(750);
  check(page.url().endsWith('#/projects'), 'mobile menu navigates to the project index');
  check(await noOverflow(page), 'mobile project index has no horizontal overflow');
  check((await page.locator('.project-card').count()) === 12, 'mobile index starts with 12 cards');
  await page.locator('.category-pill', { hasText: 'Robotics' }).click();
  await page.waitForTimeout(450);
  check((await page.locator('.project-card').count()) === 6, 'mobile category filter returns 6 Robotics projects');
  await page.locator('.project-card').first().click();
  await page.waitForTimeout(650);
  const mobileDialog = await page.locator('.project-drawer').boundingBox();
  check(!!mobileDialog && mobileDialog.width <= 390 && mobileDialog.height >= 800, 'mobile drawer fills the viewport without overflow');
  check(await noOverflow(page), 'mobile drawer has no horizontal overflow');
  await page.locator('.project-drawer__close').click();
  await page.waitForTimeout(400);
  check((await page.locator('.project-card').count()) === 6, 'closing a mobile drawer keeps the active filter');
  check(errors.length === 0, `mobile flow has no console/request errors${errors.length ? `: ${errors.slice(0, 2).join(' | ')}` : ''}`);
  await context.close();
}

await browser.close();

console.log(`\n${checks.join('\n')}`);
if (failed) {
  console.error(`\n✗ ${failed} check(s) failed.`);
  process.exit(1);
}
console.log('\n✓ All QA checks passed.');
