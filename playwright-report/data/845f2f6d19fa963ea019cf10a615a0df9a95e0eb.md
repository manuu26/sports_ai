# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.test.ts >> Public Pages >> homepage loads correctly
- Location: tests\smoke.test.ts:9:7

# Error details

```
Error: expect(page).toHaveTitle(expected) failed

Expected pattern: /Sports AI/i
Received string:  "SportsAI - Democratizing Sports Talent Assessment in India"
Timeout: 5000ms

Call log:
  - Expect "toHaveTitle" with timeout 5000ms
    7 × unexpected value "SportsAI - Democratizing Sports Talent Assessment in India"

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
      - generic [ref=e24]:
        - generic [ref=e25]:
          - generic [ref=e26]: Powered by AI Technology
          - heading "Democratizing Sports Talent Assessment in India" [level=1] [ref=e28]
          - paragraph [ref=e29]: Revolutionary AI-powered platform for comprehensive sports analysis, community engagement, and talent recognition across all levels of Indian sports.
          - generic [ref=e30]:
            - link "Participate Now" [ref=e31] [cursor=pointer]:
              - /url: /participate
              - button "Participate Now" [ref=e32]:
                - text: Participate Now
                - img [ref=e33]
            - link "Watch Demo" [ref=e35] [cursor=pointer]:
              - /url: /community
              - button "Watch Demo" [ref=e36]:
                - text: Watch Demo
                - img [ref=e37]
          - generic [ref=e39]:
            - generic [ref=e40]:
              - generic [ref=e41]: ✓
              - generic [ref=e42]: Free for Athletes
            - generic [ref=e43]:
              - generic [ref=e44]: ✓
              - generic [ref=e45]: AI-Powered Analysis
            - generic [ref=e46]:
              - generic [ref=e47]: ✓
              - generic [ref=e48]: Real-time Rankings
        - generic [ref=e52]:
          - generic [ref=e53]: 🏅
          - paragraph [ref=e54]: Athletes in action showcasing diverse Indian sports
      - generic [ref=e56]:
        - generic [ref=e57]:
          - heading "Transform Your Sports Journey" [level=2] [ref=e58]
          - paragraph [ref=e59]: Experience the future of sports assessment with our comprehensive platform
        - generic [ref=e60]:
          - generic [ref=e61]:
            - img [ref=e63]
            - heading "AI Video Analysis" [level=3] [ref=e66]
            - paragraph [ref=e67]: Advanced AI analyzes your technique and provides instant feedback
          - generic [ref=e68]:
            - img [ref=e70]
            - heading "Multi-Level Rankings" [level=3] [ref=e76]
            - paragraph [ref=e77]: Compete from zonal to national level with transparent rankings
          - generic [ref=e78]:
            - img [ref=e80]
            - heading "Community Platform" [level=3] [ref=e85]
            - paragraph [ref=e86]: Connect with athletes, coaches, and sports enthusiasts
          - generic [ref=e87]:
            - img [ref=e89]
            - heading "Gamified Progress" [level=3] [ref=e91]
            - paragraph [ref=e92]: Earn badges, medals, and achievements as you improve
      - generic [ref=e95]:
        - generic [ref=e96]:
          - generic [ref=e97]: 10K+
          - generic [ref=e98]: Active Athletes
        - generic [ref=e99]:
          - generic [ref=e100]: 500+
          - generic [ref=e101]: Sports Officials
        - generic [ref=e102]:
          - generic [ref=e103]: 50+
          - generic [ref=e104]: Sports Covered
        - generic [ref=e105]:
          - generic [ref=e106]: 1M+
          - generic [ref=e107]: Videos Analyzed
      - generic [ref=e109]:
        - heading "Ready to Elevate Your Sports Performance?" [level=2] [ref=e110]
        - paragraph [ref=e111]: Join thousands of athletes already using our platform to reach their potential
        - generic [ref=e112]:
          - link "Join as Athlete" [ref=e113] [cursor=pointer]:
            - /url: /login?role=athlete
            - button "Join as Athlete" [ref=e114]:
              - text: Join as Athlete
              - img [ref=e115]
          - link "Become a Coach" [ref=e117] [cursor=pointer]:
            - /url: /login?role=coach
            - button "Become a Coach" [ref=e118]:
              - text: Become a Coach
              - img [ref=e119]
  - contentinfo [ref=e121]:
    - generic [ref=e122]:
      - generic [ref=e123]:
        - generic [ref=e124]:
          - generic [ref=e125]:
            - generic [ref=e127]: S
            - generic [ref=e128]: SportsAI
          - paragraph [ref=e129]: Democratizing sports talent assessment in India through AI technology.
        - generic [ref=e130]:
          - heading "Product" [level=3] [ref=e131]
          - list [ref=e132]:
            - listitem [ref=e133]:
              - link "Features" [ref=e134] [cursor=pointer]:
                - /url: /features
            - listitem [ref=e135]:
              - link "Dashboard" [ref=e136] [cursor=pointer]:
                - /url: /dashboard
            - listitem [ref=e137]:
              - link "Participate" [ref=e138] [cursor=pointer]:
                - /url: /participate
        - generic [ref=e139]:
          - heading "Company" [level=3] [ref=e140]
          - list [ref=e141]:
            - listitem [ref=e142]:
              - link "About" [ref=e143] [cursor=pointer]:
                - /url: /about
            - listitem [ref=e144]:
              - link "Community" [ref=e145] [cursor=pointer]:
                - /url: /community
            - listitem [ref=e146]:
              - link "Contact" [ref=e147] [cursor=pointer]:
                - /url: /contact
        - generic [ref=e148]:
          - heading "Follow Us" [level=3] [ref=e149]
          - generic [ref=e150]:
            - link [ref=e151] [cursor=pointer]:
              - /url: "#"
              - img [ref=e152]
            - link [ref=e155] [cursor=pointer]:
              - /url: "#"
              - img [ref=e156]
            - link [ref=e159] [cursor=pointer]:
              - /url: "#"
              - img [ref=e160]
            - link [ref=e166] [cursor=pointer]:
              - /url: "#"
              - img [ref=e167]
      - generic [ref=e170]:
        - paragraph [ref=e171]: © 2026 SportsAI. All rights reserved.
        - generic [ref=e172]:
          - link "Privacy Policy" [ref=e173] [cursor=pointer]:
            - /url: "#"
          - link "Terms of Service" [ref=e174] [cursor=pointer]:
            - /url: "#"
  - button "Open Next.js Dev Tools" [ref=e180] [cursor=pointer]:
    - img [ref=e181]
  - alert [ref=e184]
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
> 11 |     await expect(page).toHaveTitle(/Sports AI/i);
     |                        ^ Error: expect(page).toHaveTitle(expected) failed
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
  34 |     await expect(page.locator('text=Sign in with Google')).toBeVisible();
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