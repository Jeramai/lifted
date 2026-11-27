import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { expectAccessible, expectFitsScreen, gotoIsolated } from './pages';

test('removes the background of several images and packs them in one ZIP', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The model download runs once per suite');
  test.setTimeout(240_000);
  await gotoIsolated(page, '/');
  await page.getByLabel('Upload image').setInputFiles(['public/samples/chair.jpg', 'public/samples/dog.jpg']);

  const images = page.getByRole('list', { name: 'Images' });
  await expect(images.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('progressbar', { name: 'Loading the model' })).toBeVisible();
  const zip = page.getByRole('button', { name: 'Download ZIP' });
  await expect(zip).toBeEnabled({ timeout: 220_000 });
  await expect(page.getByText('2 of 2 backgrounds removed.')).toBeAttached();

  const download = page.waitForEvent('download');
  await zip.click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('cutouts.zip');
  const bytes = readFileSync(await file.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  expect(bytes.includes('dog-cutout.png')).toBe(true);
  expect(bytes.includes('chair-cutout.png')).toBe(true);

  await expectAccessible(page);
  await expectFitsScreen(page);

  await page.getByRole('button', { name: 'Open chair.jpg' }).click();
  await expect(page.getByRole('link', { name: 'Download PNG' })).toHaveAttribute('download', 'chair-cutout.png');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('link', { name: 'Download PNG' })).toHaveAttribute('download', 'dog-cutout.png');
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await expect(images).toBeVisible();
});
