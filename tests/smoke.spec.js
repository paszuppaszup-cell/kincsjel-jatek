// KINCSJEL — end-to-end smoke test (#93).
// Covers the anonymous happy path: landing → hunt list → detail → game hub.
// Run with:  npx playwright test   (see playwright.config.js for baseURL).
//
// Set BASE_URL to test the live site, e.g.
//   BASE_URL=https://paszuppaszup-cell.github.io/kincsjel-jatek npx playwright test

import { test, expect } from '@playwright/test';

test('landing page renders hero and CTA', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page).toHaveTitle(/KINCSJEL/);
  await expect(page.locator('.hero__title')).toHaveText(/KINCSJEL/);
  await expect(page.locator('a.btn--primary', { hasText: 'Válassz pályát' })).toBeVisible();
});

test('hunt list loads hunts and controls', async ({ page }) => {
  await page.goto('/palyak.html');
  await expect(page.locator('#searchInput')).toBeVisible();
  await expect(page.locator('#sortSelect')).toBeVisible();
  // at least one hunt card eventually renders
  await expect(page.locator('.hunt-card').first()).toBeVisible({ timeout: 15000 });
});

test('search narrows the hunt list', async ({ page }) => {
  await page.goto('/palyak.html');
  await page.locator('.hunt-card').first().waitFor({ timeout: 15000 });
  await page.locator('#searchInput').fill('zzzznotahunt');
  await expect(page.locator('.rail-empty')).toBeVisible();
});

test('hunt detail page shows expect panel and start CTA', async ({ page }) => {
  await page.goto('/palya.html?hunt=orasmester-jele');
  await expect(page.locator('#title')).not.toHaveText('Betöltés…', { timeout: 15000 });
  await expect(page.locator('#stickyStart')).toBeVisible();
});

test('profile page shows level ring and badges', async ({ page }) => {
  await page.goto('/profilom.html');
  await expect(page.locator('#xpRing')).toBeVisible();
  await expect(page.locator('.achv')).toHaveCount(6);
});

test('leaderboard renders period toggle', async ({ page }) => {
  await page.goto('/ranglista.html');
  await expect(page.locator('#periodSeg')).toBeVisible();
});
