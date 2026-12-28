import { test, expect } from '@playwright/test';
test('homepage renders hero and navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Prepare Smarter/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Guess Paper Generator' }).first()).toBeVisible();
});
test('job page shows syllabus distribution', async ({ page }) => {
  await page.goto('/jobs/nccia-inspector');
  await expect(page.getByRole('heading', { name: /Inspector Preparation/ })).toBeVisible();
  await expect(page.getByText('Official syllabus distribution')).toBeVisible();
});
test('subject MCQs reveal explanations', async ({ page }) => {
  await page.goto('/subjects/english');
  await page.getByRole('button', { name: /Frank/ }).first().click();
  await expect(page.getByText(/Explanation:/).first()).toBeVisible();
});
test('typing test accepts input and shows live WPM', async ({ page }) => {
  await page.goto('/typing-test/english');
  await page.getByLabel('Type the passage').fill('The quick brown fox');
  await expect(page.getByText('WPM')).toBeVisible();
});
test('guess generator validates distribution total', async ({ page }) => {
  await page.goto('/guess-paper-generator');
  await page.getByRole('button', { name: /Custom Syllabus/ }).click();
  await expect(page.getByText(/Total: 100%/)).toBeVisible();
});
test('mobile viewport has drawer navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByLabel('Toggle menu').click();
  await expect(page.getByRole('link', { name: 'Past Papers' }).first()).toBeVisible();
});
