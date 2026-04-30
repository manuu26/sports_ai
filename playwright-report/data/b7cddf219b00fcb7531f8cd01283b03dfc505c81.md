# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.test.ts >> Auth Flow >> login page loads with Google sign-in button
- Location: tests\smoke.test.ts:32:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Sign in with Google')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('text=Sign in with Google')

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - banner [ref=e2]:
    - navigation [ref=e3]:
      - generic [ref=e4]:
        - link "S SportsAI" [ref=e5] [cursor=pointer]:
          - /url: /
          - generic [ref=e7]: S
          - generic [ref=e8]: SportsAI
        - generic [ref=e9]:
          - link "Home" [ref=e10] [cursor=pointer]:
            - /url: /
          - link "About" [ref=e11] [cursor=pointer]:
            - /url: /about
          - link "Features" [ref=e12] [cursor=pointer]:
            - /url: /features
          - link "Community" [ref=e13] [cursor=pointer]:
            - /url: /community
          - link "Participate" [ref=e14] [cursor=pointer]:
            - /url: /participate
          - link "Dashboard" [ref=e15] [cursor=pointer]:
            - /url: /dashboard
          - link "Contact us" [ref=e16] [cursor=pointer]:
            - /url: /contact
        - generic [ref=e17]:
          - link "Login" [ref=e18] [cursor=pointer]:
            - /url: /login
          - link "Join Now" [ref=e19] [cursor=pointer]:
            - /url: /login?role=athlete
  - main [ref=e20]:
    - main [ref=e21]:
      - generic [ref=e22]:
        - generic [ref=e23]:
          - generic [ref=e24]:
            - generic [ref=e26]: S
            - generic [ref=e27]: SportsAI
          - paragraph [ref=e28]: Welcome back
        - generic [ref=e29]:
          - generic [ref=e30]:
            - link "Login" [ref=e31] [cursor=pointer]:
              - /url: /login?role=athlete&mode=login
            - link "Sign Up" [ref=e32] [cursor=pointer]:
              - /url: /login?role=athlete&mode=signup
          - generic [ref=e33]:
            - generic [ref=e34]:
              - generic [ref=e35]: Role
              - generic [ref=e36]:
                - button "Athlete" [ref=e37]
                - button "Coach" [ref=e38]
                - button "Official" [ref=e39]
            - generic [ref=e40]:
              - generic [ref=e41]: Email Address *
              - generic [ref=e42]:
                - img [ref=e43]
                - textbox "your@email.com" [ref=e46]
            - generic [ref=e47]:
              - generic [ref=e48]: Password *
              - generic [ref=e49]:
                - img [ref=e50]
                - textbox "Enter your password" [ref=e53]
                - button [ref=e54]:
                  - img [ref=e55]
            - button "Sign In" [ref=e58]:
              - text: Sign In
              - img [ref=e59]
            - generic [ref=e65]: or continue with
            - button "Google" [ref=e67]
          - paragraph [ref=e68]:
            - text: Don't have an account?
            - link "Sign up" [ref=e69] [cursor=pointer]:
              - /url: /login?role=athlete&mode=signup
        - paragraph [ref=e70]:
          - text: By logging in, you agree to our
          - link "Terms of Service" [ref=e71] [cursor=pointer]:
            - /url: /terms
          - text: and
          - link "Privacy Policy" [ref=e72] [cursor=pointer]:
            - /url: /privacy
  - contentinfo [ref=e73]:
    - generic [ref=e74]:
      - generic [ref=e75]:
        - generic [ref=e76]:
          - generic [ref=e77]:
            - generic [ref=e79]: S
            - generic [ref=e80]: SportsAI
          - paragraph [ref=e81]: Democratizing sports talent assessment in India through AI technology.
        - generic [ref=e82]:
          - heading "Product" [level=3] [ref=e83]
          - list [ref=e84]:
            - listitem [ref=e85]:
              - link "Features" [ref=e86] [cursor=pointer]:
                - /url: /features
            - listitem [ref=e87]:
              - link "Dashboard" [ref=e88] [cursor=pointer]:
                - /url: /dashboard
            - listitem [ref=e89]:
              - link "Participate" [ref=e90] [cursor=pointer]:
                - /url: /participate
        - generic [ref=e91]:
          - heading "Company" [level=3] [ref=e92]
          - list [ref=e93]:
            - listitem [ref=e94]:
              - link "About" [ref=e95] [cursor=pointer]:
                - /url: /about
            - listitem [ref=e96]:
              - link "Community" [ref=e97] [cursor=pointer]:
                - /url: /community
            - listitem [ref=e98]:
              - link "Contact" [ref=e99] [cursor=pointer]:
                - /url: /contact
        - generic [ref=e100]:
          - heading "Follow Us" [level=3] [ref=e101]
          - generic [ref=e102]:
            - link [ref=e103] [cursor=pointer]:
              - /url: "#"
              - img [ref=e104]
            - link [ref=e107] [cursor=pointer]:
              - /url: "#"
              - img [ref=e108]
            - link [ref=e111] [cursor=pointer]:
              - /url: "#"
              - img [ref=e112]
            - link [ref=e118] [cursor=pointer]:
              - /url: "#"
              - img [ref=e119]
      - generic [ref=e122]:
        - paragraph [ref=e123]: © 2026 SportsAI. All rights reserved.
        - generic [ref=e124]:
          - link "Privacy Policy" [ref=e125] [cursor=pointer]:
            - /url: "#"
          - link "Terms of Service" [ref=e126] [cursor=pointer]:
            - /url: "#"
  - button "Open Next.js Dev Tools" [ref=e132] [cursor=pointer]:
    - img [ref=e133]
  - alert [ref=e136]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | /**
  4  |  * Smoke tests for core application flows
  5  |  * These tests verify the app loads and basic functionality works
  6  |  */
  7  | 
  8  | test.describe('Public Pages', () => {
  9  |   test('homepage loads correctly', async ({ page }) => {
  10 |     await page.goto('/');
  11 |     await expect(page).toHaveTitle(/Sports AI/i);
  12 |     await expect(page.locator('text=Track your performance')).toBeVisible();
  13 |   });
  14 | 
  15 |   test('about page loads', async ({ page }) => {
  16 |     await page.goto('/about');
  17 |     await expect(page.locator('h1')).toBeVisible();
  18 |   });
  19 | 
  20 |   test('features page loads', async ({ page }) => {
  21 |     await page.goto('/features');
  22 |     await expect(page.locator('h1')).toBeVisible();
  23 |   });
  24 | 
  25 |   test('contact page loads', async ({ page }) => {
  26 |     await page.goto('/contact');
  27 |     await expect(page.locator('h1')).toBeVisible();
  28 |   });
  29 | });
  30 | 
  31 | test.describe('Auth Flow', () => {
  32 |   test('login page loads with Google sign-in button', async ({ page }) => {
  33 |     await page.goto('/login');
> 34 |     await expect(page.locator('text=Sign in with Google')).toBeVisible();
     |                                                            ^ Error: expect(locator).toBeVisible() failed
  35 |   });
  36 | 
  37 |   test('unauthenticated user redirected from dashboard', async ({ page }) => {
  38 |     await page.goto('/dashboard');
  39 |     // Should redirect to login
  40 |     await expect(page).toHaveURL(/login/);
  41 |   });
  42 | 
  43 |   test('unauthenticated user redirected from upload', async ({ page }) => {
  44 |     await page.goto('/upload');
  45 |     // Should redirect to login
  46 |     await expect(page).toHaveURL(/login/);
  47 |   });
  48 | });
  49 | 
  50 | test.describe('Community Flow', () => {
  51 |   test('community page loads and displays post form or login prompt', async ({ page }) => {
  52 |     await page.goto('/community');
  53 |     // Page should load
  54 |     await expect(page.locator('h1:has-text("Community")')).toBeVisible();
  55 |     // Should show either login prompt or create post form
  56 |     const hasLoginPrompt = await page.locator('text=Login to post').isVisible();
  57 |     const hasCreateForm = await page.locator('textarea').isVisible();
  58 |     expect(hasLoginPrompt || hasCreateForm).toBe(true);
  59 |   });
  60 | 
  61 |   test('can filter community posts by sport', async ({ page }) => {
  62 |     await page.goto('/community');
  63 |     const filterSelect = page.locator('select');
  64 |     await expect(filterSelect).toBeVisible();
  65 |   });
  66 | });
  67 | 
```