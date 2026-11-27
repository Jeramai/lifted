import { test } from '@playwright/test';
import { expectAccessible, expectFitsScreen, sitemapPaths } from './pages';

for (const path of [...sitemapPaths(), '/404.html']) {
  test(`${path} is accessible and fits the screen`, async ({ page }) => {
    await page.goto(path);
    await expectAccessible(page);
    await expectFitsScreen(page);
  });
}
