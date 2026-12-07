import { expect, test, type Page } from '@playwright/test';

const SAMPLE_QUIZ_ID = '30000000-0000-4000-8000-000000000001';
const SAMPLE_QUIZ_SLUG = 'prepositions-of-place-in-on-under';
const SAMPLE_QUIZ_PATH = `/resource/${SAMPLE_QUIZ_ID}/${SAMPLE_QUIZ_SLUG}`;

const SAMPLE_MATCHUP_ID = '30000000-0000-4000-8000-000000000007';
const SAMPLE_MATCHUP_SLUG = 'computer-hardware-terms';
const SAMPLE_MATCHUP_PATH = `/resource/${SAMPLE_MATCHUP_ID}/${SAMPLE_MATCHUP_SLUG}`;

const SAMPLE_ASSIGNMENT_CODE = 'DEMO1001';
const SAMPLE_ASSIGNMENT_ID = '40000000-0000-4000-8000-000000000001';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

interface ErrorMonitor {
  consoleErrors: string[];
  pageErrors: string[];
}

function attachErrorMonitor(page: Page): ErrorMonitor {
  const monitor: ErrorMonitor = {
    consoleErrors: [],
    pageErrors: [],
  };

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      monitor.consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    monitor.pageErrors.push(err.message);
  });

  return monitor;
}

async function dismissCookieBannerIfPresent(page: Page): Promise<void> {
  const acceptBtn = page
    .getByRole('region')
    .getByRole('button', { name: /Chấp nhận tất cả|Accept/i });
  if (await acceptBtn.isVisible().catch(() => false)) {
    await acceptBtn.click();
  }
}

async function dismissProactiveModalIfPresent(page: Page): Promise<void> {
  const continueGuestBtn = page.getByRole('button', {
    name: /Đóng và tiếp tục chơi thử|Dismiss and keep playing/i,
  });
  if (await continueGuestBtn.isVisible().catch(() => false)) {
    await continueGuestBtn.click();
    await expect(continueGuestBtn).toBeHidden();
  }
}

async function assertZeroOverflowAndErrors(
  page: Page,
  monitor: ErrorMonitor,
  routeLabel: string
): Promise<void> {
  expect(
    monitor.consoleErrors,
    `Console errors on ${routeLabel}`
  ).toEqual([]);
  expect(
    monitor.pageErrors,
    `Uncaught page errors on ${routeLabel}`
  ).toEqual([]);

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    bodyText: document.body.innerText ?? '',
  }));

  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${routeLabel}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`
  ).toBeLessThanOrEqual(metrics.clientWidth);

  expect(metrics.bodyText.toLowerCase()).not.toContain('wordwall');
}

test.describe('Security Headers Verification', () => {
  test('applies X-Frame-Options SAMEORIGIN and frame-ancestors self outside /embed/*, and frame-ancestors * only on /embed/*', async ({
    request,
  }) => {
    const standardRoutes = ['/', SAMPLE_QUIZ_PATH, '/community', '/features'];
    for (const route of standardRoutes) {
      const res = await request.get(route);
      expect(res.status(), `Expected 200 for ${route}`).toBe(200);
      const headers = res.headers();
      expect(headers['x-frame-options']).toBe('SAMEORIGIN');
      expect(headers['content-security-policy']).toContain("frame-ancestors 'self'");
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    }

    const embedRoutes = [
      `/embed/${SAMPLE_QUIZ_ID}`,
      `/en/embed/${SAMPLE_QUIZ_ID}`,
    ];
    for (const route of embedRoutes) {
      const res = await request.get(route);
      expect(res.status(), `Expected 200 for ${route}`).toBe(200);
      const headers = res.headers();
      expect(headers['content-security-policy']).toContain('frame-ancestors *');
      expect(headers['x-frame-options']).toBeUndefined();
      expect(headers['x-content-type-options']).toBe('nosniff');
    }
  });
});

test.describe('Responsive & Accessibility Audit', () => {
  test('checks zero overflow and zero console errors across 1440x900, 768x1024, and 390x844 on core routes', async ({
    page,
  }) => {
    const routes = [
      '/',
      '/community',
      SAMPLE_QUIZ_PATH,
      '/features',
      '/create',
      `/play/${SAMPLE_ASSIGNMENT_CODE}`,
    ] as const;

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of routes) {
        const monitor = attachErrorMonitor(page);
        await page.goto(route);
        await dismissCookieBannerIfPresent(page);
        if (route === SAMPLE_QUIZ_PATH) {
          await page.waitForTimeout(1300);
          await dismissProactiveModalIfPresent(page);
        }
        await assertZeroOverflowAndErrors(
          page,
          monitor,
          `${route} @ ${vp.width}x${vp.height}`
        );
      }
    }
  });

  test('verifies >= 44x44px gameplay touch targets, keyboard/tap DnD alternative, visible focus ring, and prefers-reduced-motion', async ({
    page,
  }) => {
    const monitor = attachErrorMonitor(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // Confirm reduced motion media query matches
    await page.goto(SAMPLE_QUIZ_PATH);
    await dismissCookieBannerIfPresent(page);
    const reducedMatches = await page.evaluate(
      () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    expect(reducedMatches).toBe(true);

    await page.waitForTimeout(1300);
    await dismissProactiveModalIfPresent(page);

    // Play button >= 44x44px
    const playBtn = page.getByTestId('gameshell-play-btn');
    await expect(playBtn).toBeVisible();
    const playBox = await playBtn.boundingBox();
    expect(playBox).not.toBeNull();
    expect(playBox!.width).toBeGreaterThanOrEqual(44);
    expect(playBox!.height).toBeGreaterThanOrEqual(44);

    // Keyboard Tab focus ring visibility check
    await playBtn.focus();
    const hasFocusStyle = await playBtn.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return (
        style.outlineStyle !== 'none' ||
        style.boxShadow !== 'none'
      );
    });
    expect(hasFocusStyle).toBe(true);

    // Enter quiz gameplay and verify option buttons >= 44x44px on mobile
    await playBtn.click();
    const options = page.locator('[data-testid^="quiz-option-"]');
    // Templates are lazy-loaded via next/dynamic; count() does not auto-wait.
    await expect(options.first()).toBeVisible();
    const optCount = await options.count();
    expect(optCount).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < optCount; i++) {
      const box = await options.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // Verify Match up drag-and-drop keyboard/tap alternative & >= 44x44px keyword targets
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(SAMPLE_MATCHUP_PATH);
    await dismissCookieBannerIfPresent(page);
    await page.waitForTimeout(1300);
    await dismissProactiveModalIfPresent(page);

    await page.getByTestId('gameshell-play-btn').click();
    const firstKeyword = page.locator('[data-testid^="matchup-keyword-"]').first();
    await expect(firstKeyword).toBeVisible();
    const kwBox = await firstKeyword.boundingBox();
    expect(kwBox).not.toBeNull();
    expect(kwBox!.width).toBeGreaterThanOrEqual(44);
    expect(kwBox!.height).toBeGreaterThanOrEqual(44);

    // Tap/keyboard selection updates aria-pressed="true" and aria-live status
    await firstKeyword.click();
    await expect(firstKeyword).toHaveAttribute('aria-pressed', 'true');
    const liveRegionText = await page
      .locator('[data-testid="game-shell"] [role="status"][aria-live="polite"]')
      .textContent();
    expect((liveRegionText ?? '').trim().length).toBeGreaterThan(0);

    await assertZeroOverflowAndErrors(page, monitor, 'MatchUp a11y');
  });
});

test.describe('Full Smoke E2E Flow', () => {
  test('verifies login -> create -> play -> switch template -> set assignment -> submit -> view results (live Supabase or offline fallback with route interception)', async ({
    page,
    request,
  }) => {
    const monitor = attachErrorMonitor(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Check whether Supabase is configured in the active environment
    const healthRes = await request.get('/api/health');
    expect(healthRes.status()).toBe(200);
    const health = (await healthRes.json()) as {
      status: string;
      supabaseConfigured: boolean;
    };

    // 1. Validate /account/login form & client-side error feedback
    await page.goto('/account/login');
    await dismissCookieBannerIfPresent(page);
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();
    await page.locator('form button[type="submit"]').click();
    await expect(page.locator('form [role="alert"]')).toBeVisible();

    if (health.supabaseConfigured) {
      // Live Supabase + seeded demo account flow
      await page.locator('#login-email').fill('standard@demo.local');
      await page.locator('#login-password').fill('DemoStandard123!');
      await page.locator('form button[type="submit"]').click();
      await page.waitForURL(/\/(myactivities|en\/myactivities)/, {
        timeout: 15000,
      });

      // Create activity
      await page.goto('/create');
      await page.getByTestId('template-card-quiz').click();
      const createdTitle = `Smoke Quiz ${Date.now()}`;
      await page.getByTestId('activity-title-input').fill(createdTitle);

      // Fill Question 1 prompt & first two options
      await page.locator('input[id$="-prompt"]').first().fill('2 + 3 = ?');
      const optionInputs = page.locator('input[placeholder*="Option"], input[placeholder*="Đáp án"], input[aria-label*="Option"], input[aria-label*="Đáp án"]');
      await optionInputs.nth(0).fill('5');
      await optionInputs.nth(1).fill('4');
      await optionInputs.nth(2).fill('6');
      await optionInputs.nth(3).fill('7');

      await page.getByTestId('editor-done-btn').click();
      await page.waitForURL(/\/resource\/[0-9a-f-]+\//, { timeout: 15000 });

      // Play & switch template
      const gameShell = page.getByTestId('game-shell');
      await expect(gameShell).toHaveAttribute('data-phase', 'start');
      await page.getByTestId('gameshell-play-btn').click();
      await expect(gameShell).toHaveAttribute('data-phase', 'playing');
      await page.getByTestId('quiz-option-0').click();
      await expect(gameShell).toHaveAttribute('data-phase', 'end', {
        timeout: 5000,
      });

      await page
        .locator('[data-testid="switch-template-gameshow-quiz"]:visible')
        .first()
        .click();
      await expect(gameShell).toHaveAttribute('data-phase', 'start');

      // Set Assignment
      await page.getByTestId('workspace-set-assignment-btn').click();
      await expect(page.getByTestId('set-assignment-modal')).toBeVisible();
      await page.getByTestId('assignment-submit-btn').click();
      await expect(page.getByTestId('assignment-created-result')).toBeVisible({
        timeout: 10000,
      });
      const accessCode = (
        await page.getByTestId('assignment-access-code').innerText()
      ).trim();
      expect(accessCode.length).toBeGreaterThanOrEqual(6);

      // Student play & submit
      await page.goto(`/play/${accessCode}`);
      await page.getByTestId('student-name-input').fill('Học sinh Smoke');
      await page.getByTestId('student-start-btn').click();
      await page.getByTestId('gameshell-play-btn').click();
      await page.getByTestId('quiz-option-0').click();
      await expect(page.getByTestId('student-submission-status')).toBeVisible({
        timeout: 10000,
      });

      // View Results dashboard (4 sections + CSV export)
      await page.goto('/myresults');
      await expect(page.getByTestId('myresults-list')).toBeVisible();
      await page.locator('a[href*="/myresults/"]').first().click();
      await page.waitForURL(/\/myresults\/[0-9a-f-]+/);
      await expect(page.getByTestId('results-kpis')).toBeVisible();
      await expect(page.getByTestId('results-distribution-chart')).toBeVisible();
      await expect(page.getByTestId('results-by-question')).toBeVisible();
      await expect(page.getByTestId('results-by-student')).toBeVisible();

      const exportHref = await page
        .getByTestId('export-csv-btn')
        .getAttribute('href');
      expect(exportHref).toBeTruthy();
      const csvRes = await page.request.get(exportHref!);
      expect(csvRes.status()).toBe(200);
      expect(csvRes.headers()['content-type']).toContain('text/csv');
    } else {
      // Offline / unconfigured Supabase mode: verify auth gates + full /community, player, & /play/DEMO1001 submission via page.route
      await page.goto('/create');
      await dismissCookieBannerIfPresent(page);
      await expect(page.getByRole('link', { name: /Đăng nhập|Log In/i }).first()).toBeVisible();

      await page.goto('/myresults');
      await expect(page.getByTestId('myresults-auth-gate')).toBeVisible();

      await page.goto(`/myresults/${SAMPLE_ASSIGNMENT_ID}`);
      await expect(page.getByTestId('myresults-detail-auth-gate')).toBeVisible();

      // Community discovery & search gating
      await page.goto('/community');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.getByTestId('community-search-input').fill('grammar');
      await page.getByTestId('community-search-btn').click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByTestId('community-grid')).toBeVisible();

      // Player play + switch template
      await page.goto(SAMPLE_QUIZ_PATH);
      await page.waitForTimeout(1300);
      await dismissProactiveModalIfPresent(page);
      await page.getByTestId('gameshell-play-btn').click();
      await expect(page.getByTestId('game-shell')).toHaveAttribute(
        'data-phase',
        'playing'
      );
      await page
        .locator('[data-testid="switch-template-gameshow-quiz"]:visible')
        .first()
        .click();
      await expect(page.getByTestId('game-shell')).toHaveAttribute(
        'data-phase',
        'start'
      );

      // Student /play/DEMO1001 submit + leaderboard via Playwright network interception
      let capturedSubmissionBody: Record<string, unknown> | null = null;

      await page.route(
        `**/api/v1/assignments/${SAMPLE_ASSIGNMENT_CODE}/leaderboard`,
        async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              entries: [
                {
                  studentName: 'Minh An',
                  score: 5,
                  maxScore: 5,
                  durationMs: 12000,
                  submittedAt: '2026-12-07T10:00:00.000Z',
                },
              ],
            }),
          });
        }
      );

      await page.route(
        `**/api/v1/assignments/${SAMPLE_ASSIGNMENT_CODE}/submissions`,
        async (route) => {
          const payload = route.request().postDataJSON() as Record<string, unknown>;
          capturedSubmissionBody = payload;
          await route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify({
              submissionId: '50000000-0000-4000-8000-000000000999',
              score: 5,
              maxScore: 5,
              accuracyPct: 100,
              showAnswers: true,
              showLeaderboard: true,
              verifiedResponses: Array.isArray(payload.itemResponses)
                ? payload.itemResponses
                : [],
              leaderboard: [
                {
                  studentName: String(payload.studentName ?? 'Minh An'),
                  score: 5,
                  maxScore: 5,
                  durationMs: Number(payload.durationMs ?? 12000),
                  submittedAt: '2026-12-07T10:00:00.000Z',
                },
              ],
            }),
          });
        }
      );

      await page.goto(`/play/${SAMPLE_ASSIGNMENT_CODE}`);
      await expect(page.getByTestId('student-name-card')).toBeVisible();
      await page.getByTestId('student-name-input').fill('Minh An');
      await page.getByTestId('student-start-btn').click();

      const studentShell = page.getByTestId('game-shell');
      await expect(studentShell).toHaveAttribute('data-phase', 'start');
      await page.getByTestId('gameshell-play-btn').click();
      await expect(studentShell).toHaveAttribute('data-phase', 'playing');

      for (let q = 0; q < 5; q++) {
        const opt = page.getByTestId('quiz-option-0');
        await expect(opt).toBeVisible();
        await expect(opt).toBeEnabled();
        await opt.click();
        if (q < 4) {
          await expect(page.getByTestId('gameshell-progress')).toContainText(
            `${q + 2}`
          );
        }
      }

      await expect(studentShell).toHaveAttribute('data-phase', 'end', {
        timeout: 5000,
      });
      await expect(page.getByTestId('student-submission-status')).toBeVisible();
      expect(capturedSubmissionBody).not.toBeNull();
      expect(capturedSubmissionBody!['studentName']).toBe('Minh An');
      expect(
        Array.isArray(capturedSubmissionBody!['itemResponses'])
      ).toBe(true);

      await page.getByTestId('student-show-answers-btn').click();
      await expect(page.getByTestId('student-answers-review')).toBeVisible();
      await expect(page.getByTestId('student-leaderboard-card')).toBeVisible();
      await expect(page.getByTestId('student-leaderboard-card')).toContainText(
        'Minh An'
      );
    }

    await assertZeroOverflowAndErrors(page, monitor, 'full-smoke-e2e');
  });
});
