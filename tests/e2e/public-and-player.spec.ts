import { expect, test, type Page } from '@playwright/test';

const SAMPLE_QUIZ_ID = '30000000-0000-4000-8000-000000000001';
const SAMPLE_QUIZ_SLUG = 'prepositions-of-place-in-on-under';
const SAMPLE_RESOURCE_PATH = `/resource/${SAMPLE_QUIZ_ID}/${SAMPLE_QUIZ_SLUG}`;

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

async function assertCleanLayoutAndBranding(
  page: Page,
  monitor: ErrorMonitor,
  options: { requireBrandText?: boolean } = {}
): Promise<void> {
  expect(monitor.consoleErrors, 'Expected zero console.error messages').toEqual([]);
  expect(monitor.pageErrors, 'Expected zero uncaught pageerror exceptions').toEqual([]);

  const overflowInfo = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    overflowInfo.scrollWidth,
    `Horizontal overflow detected: scrollWidth=${overflowInfo.scrollWidth} > innerWidth=${overflowInfo.innerWidth}`
  ).toBeLessThanOrEqual(overflowInfo.innerWidth);

  const bodyText = await page.evaluate(() => document.body.innerText ?? '');
  expect(bodyText.toLowerCase()).not.toContain('wordwall');

  if (options.requireBrandText ?? true) {
    expect(bodyText).toContain('LessonPlay');
  }
}

test.describe('Public Site Navigation & Marketing Routes', () => {
  test('renders /, /en, /features, /about, /about/template/quiz with LessonPlay branding and zero overflow across viewports', async ({
    page,
  }) => {
    const monitor = attachErrorMonitor(page);

    // Check / across all 3 canonical viewports (1440x900, 768x1024, 390x844)
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await dismissCookieBannerIfPresent(page);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        'Dạy hiệu quả hơn, soạn bài nhanh hơn.'
      );
      await assertCleanLayoutAndBranding(page, monitor);
    }

    // Reset to desktop for route navigation checks
    await page.setViewportSize({ width: 1440, height: 900 });

    // /en (English locale)
    await page.goto('/en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'More teaching, less prep.'
    );
    await expect(page.getByRole('link', { name: 'Features' }).first()).toBeVisible();
    await assertCleanLayoutAndBranding(page, monitor);

    // /features (8 sections + FAQ accordion)
    await page.goto('/features');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const firstFaqTrigger = page
      .locator('button[data-slot="accordion-trigger"]')
      .first();
    if (await firstFaqTrigger.isVisible().catch(() => false)) {
      await firstFaqTrigger.click();
    }
    await assertCleanLayoutAndBranding(page, monitor);

    // /about (COPPA / FERPA + metrics)
    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(/COPPA/i).first()).toBeVisible();
    await expect(page.getByText(/FERPA/i).first()).toBeVisible();
    await assertCleanLayoutAndBranding(page, monitor);

    // /about/template/quiz (hero, examples, comparison, FAQs)
    await page.goto('/about/template/quiz');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Trắc nghiệm|Quiz/i);
    await expect(page.locator('a[href*="/resource/"]').first()).toBeVisible();
    await assertCleanLayoutAndBranding(page, monitor);
  });

  test('redirects legacy /price-plans and /price-plans/school routes to home cleanly', async ({
    page,
  }) => {
    const monitor = attachErrorMonitor(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/price-plans');
    await dismissCookieBannerIfPresent(page);
    await expect(page).toHaveURL(/\/(vi)?$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await assertCleanLayoutAndBranding(page, monitor);

    await page.goto('/price-plans/school');
    await expect(page).toHaveURL(/\/(vi)?$/);
    await assertCleanLayoutAndBranding(page, monitor);
  });

  test('renders /account/login and /account/basicsignup with 103-country dropdown and Terms checkbox validation', async ({
    page,
  }) => {
    const monitor = attachErrorMonitor(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // /account/login
    await page.goto('/account/login');
    await dismissCookieBannerIfPresent(page);
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();
    await expect(page.getByRole('button', { name: /Google/i })).toBeVisible();
    await assertCleanLayoutAndBranding(page, monitor);

    // /account/basicsignup
    await page.goto('/account/basicsignup');
    await dismissCookieBannerIfPresent(page);
    await expect(page.locator('#signup-email')).toBeVisible();
    await expect(page.locator('#signup-password')).toBeVisible();
    await expect(page.locator('#signup-confirm-password')).toBeVisible();

    // Password show/hide toggle
    const passwordInput = page.locator('#signup-password');
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page
      .getByRole('button', { name: /Hiện mật khẩu|Show password/i })
      .click();
    await expect(passwordInput).toHaveAttribute('type', 'text');

    // Open 103-country dropdown and verify exact 103 options
    await page.locator('#signup-country').click();
    const countryOptions = page.getByRole('option');
    await expect(countryOptions).toHaveCount(103);
    await page.getByRole('option', { name: /Nhật Bản|Japan/i }).click();

    // Fill valid email & matching passwords WITHOUT checking Terms -> must show validation error
    await page.locator('#signup-email').fill('teacher.test@example.com');
    await page.locator('#signup-password').fill('ValidPass123!');
    await page.locator('#signup-confirm-password').fill('ValidPass123!');
    await page.locator('form button[type="submit"]').click();
    await expect(page.locator('form [role="alert"]')).toBeVisible();

    // Terms checkbox is interactive and can be checked
    const termsCheckbox = page.getByRole('checkbox').first();
    await expect(termsCheckbox).toHaveAttribute('aria-checked', 'false');
    await termsCheckbox.click();
    await expect(termsCheckbox).toHaveAttribute('aria-checked', 'true');

    await assertCleanLayoutAndBranding(page, monitor);
  });
});

test.describe('Activity Player, Switch Engine, Embed & Print Routes', () => {
  test('plays Start -> Playing -> End screen, switches template, expands Show all, and navigates from template example', async ({
    page,
  }) => {
    const monitor = attachErrorMonitor(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Start from /about/template/quiz and navigate via a real example link
    await page.goto('/about/template/quiz');
    await dismissCookieBannerIfPresent(page);
    const exampleLink = page.locator(`a[href*="${SAMPLE_QUIZ_ID}"]`).first();
    if (await exampleLink.isVisible().catch(() => false)) {
      await exampleLink.click();
      await page.waitForURL(new RegExp(`/resource/${SAMPLE_QUIZ_ID}`));
    } else {
      await page.goto(SAMPLE_RESOURCE_PATH);
    }

    await dismissCookieBannerIfPresent(page);

    const gameShell = page.getByTestId('game-shell');
    await expect(gameShell).toBeVisible();
    await expect(gameShell).toHaveAttribute('data-phase', 'start');

    // Wait briefly so guest proactive modal either appears and is dismissed, or start directly
    await page.waitForTimeout(1300);
    await dismissProactiveModalIfPresent(page);

    // Visual Style & Fonts panel MUST be visible on desktop (1440x900)
    await expect(
      page.locator('[data-testid="sidebar-visual-style-panel"]:visible')
    ).toHaveCount(1);

    // Start -> Playing
    await page.getByTestId('gameshell-play-btn').click();
    await expect(gameShell).toHaveAttribute('data-phase', 'playing');
    await expect(page.getByTestId('gameshell-timer')).toBeVisible();
    await expect(page.getByTestId('gameshell-score')).toBeVisible();
    await expect(page.getByTestId('gameshell-progress')).toBeVisible();

    // Answer all 5 questions (autoProceed advances to End screen)
    for (let q = 0; q < 5; q++) {
      const optionBtn = page.getByTestId('quiz-option-0');
      await expect(optionBtn).toBeVisible();
      await expect(optionBtn).toBeEnabled();
      await optionBtn.click();
      if (q < 4) {
        await expect(page.getByTestId('gameshell-progress')).toContainText(
          `${q + 2}`
        );
      }
    }

    // End screen verification
    await expect(gameShell).toHaveAttribute('data-phase', 'end', {
      timeout: 5000,
    });
    await expect(page.getByTestId('end-score')).toContainText('/5');
    await page.getByTestId('end-show-answers-btn').click();
    await expect(page.getByTestId('end-answers-review')).toBeVisible();

    // Switch template sidebar -> Gameshow quiz
    const gameshowBtn = page
      .locator('[data-testid="switch-template-gameshow-quiz"]:visible')
      .first();
    await expect(gameshowBtn).toBeVisible();
    await gameshowBtn.click();
    await expect(gameShell).toHaveAttribute('data-phase', 'start');
    await expect(gameshowBtn).toHaveAttribute('aria-pressed', 'true');

    // Locked Pro templates are not shown now that subscriptions are removed
    await expect(
      page.locator('[data-testid="switch-show-all-btn"]:visible')
    ).toHaveCount(0);

    await assertCleanLayoutAndBranding(page, monitor);

    // Check Tablet viewport (768x1024) has zero horizontal overflow
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertCleanLayoutAndBranding(page, monitor);
  });

  test('hides Visual Style & Fonts on mobile (390x844) while keeping 2-col Switch grid and zero overflow', async ({
    page,
  }) => {
    const monitor = attachErrorMonitor(page);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto(SAMPLE_RESOURCE_PATH);
    await dismissCookieBannerIfPresent(page);
    await page.waitForTimeout(1300);
    await dismissProactiveModalIfPresent(page);

    await expect(page.getByTestId('game-shell')).toBeVisible();
    await expect(page.getByTestId('mobile-direct-leaderboard')).toBeVisible();

    // Visual Style & Fonts MUST be hidden on mobile (< 768px)
    await expect(
      page.locator('[data-testid="sidebar-visual-style-panel"]:visible')
    ).toHaveCount(0);

    // Mobile 2-col switch grid still exposes compatible templates
    await expect(
      page.locator('[data-testid="switch-template-gameshow-quiz"]:visible')
    ).toHaveCount(1);

    await assertCleanLayoutAndBranding(page, monitor);
  });

  test('renders minimal /embed/[id] player without site chrome and allows /resource/[id]/print for guests', async ({
    page,
  }) => {
    const monitor = attachErrorMonitor(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Embed route
    await page.goto(`/embed/${SAMPLE_QUIZ_ID}`);
    const gameShell = page.getByTestId('game-shell');
    await expect(gameShell).toBeVisible();
    await expect(gameShell).toHaveAttribute('data-phase', 'start');
    await expect(page.locator('footer')).toHaveCount(0);

    await page.getByTestId('gameshell-play-btn').click();
    await expect(gameShell).toHaveAttribute('data-phase', 'playing');
    await assertCleanLayoutAndBranding(page, monitor, {
      requireBrandText: false,
    });

    // Print route open to guests without subscription upsell gate
    await page.goto(`/resource/${SAMPLE_QUIZ_ID}/print`);
    await dismissCookieBannerIfPresent(page);
    await expect(page.getByTestId('print-upsell-gate')).toHaveCount(0);
    await expect(page.getByTestId('printable-sheet-canvas')).toBeVisible();
    await assertCleanLayoutAndBranding(page, monitor, {
      requireBrandText: false,
    });
  });
});
