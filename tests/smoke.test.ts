import { test, expect } from '@playwright/test';

/**
 * Smoke tests for core application flows
 * These tests verify the app loads and basic functionality works
 */

test.describe('Public Pages', () => {
test('homepage loads correctly', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/SportsAI/i);
    await expect(page.locator('text=Track your performance')).toBeVisible();
  });

  test('about page loads', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('features page loads', async ({ page }) => {
    await page.goto('/features');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('contact page loads', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.locator('h1')).toBeVisible();
  });
});

test.describe('Auth Flow', () => {
test('login page loads with Google sign-in button', async ({ page }) => {
    await page.goto('/login');
    // Check for either "Google" or "Sign in with Google" text
    const hasGoogleButton = await page.locator('button:has-text("Google")').isVisible();
    expect(hasGoogleButton).toBe(true);
  });

  test('unauthenticated user redirected from dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    // Should redirect to login
    await expect(page).toHaveURL(/login/);
  });

  test('unauthenticated user redirected from upload', async ({ page }) => {
    await page.goto('/upload');
    // Should redirect to login
    await expect(page).toHaveURL(/login/);
  });
});

test.describe('Community Flow', () => {
  test('community page loads and displays post form or login prompt', async ({ page }) => {
    await page.goto('/community');
    // Page should load
    await expect(page.locator('h1:has-text("Community")')).toBeVisible();
    // Should show either login prompt or create post form
    const hasLoginPrompt = await page.locator('text=Login to post').isVisible();
    const hasCreateForm = await page.locator('textarea').isVisible();
    expect(hasLoginPrompt || hasCreateForm).toBe(true);
  });

  test('can filter community posts by sport', async ({ page }) => {
    await page.goto('/community');
    const filterSelect = page.locator('select');
    await expect(filterSelect).toBeVisible();
  });
});
