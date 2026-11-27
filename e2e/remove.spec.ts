import { expect, test } from '@playwright/test';
import { expectAccessible, expectFitsScreen, gotoIsolated } from './pages';

test('removes the background of a sample and offers a transparent PNG', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The model download runs once per suite');
  test.setTimeout(240_000);
  await gotoIsolated(page, '/');
  await page.getByRole('group', { name: 'Samples' }).getByRole('button').first().click();
  const download = page.getByRole('link', { name: 'Download PNG' });
  await expect(download).toBeVisible({ timeout: 220_000 });
  await expect(download).toHaveAttribute('download', 'portrait-cutout.png');

  const cutout = page.getByRole('img', { name: 'Image without background' });
  const transparent = await cutout.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight);
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let clear = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 16) clear++;
    return clear / (data.length / 4);
  });
  expect(transparent).toBeGreaterThan(0.1);
  expect(transparent).toBeLessThan(0.9);

  await expectAccessible(page);
  await expectFitsScreen(page);
});

test('releases an idle model and loads it again from the cache', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The model download runs once per suite');
  test.setTimeout(240_000);
  await page.clock.install();
  await gotoIsolated(page, '/');
  const samples = page.getByRole('group', { name: 'Samples' }).getByRole('button');
  const download = page.getByRole('link', { name: 'Download PNG' });
  await samples.nth(1).click();
  await expect(download).toHaveAttribute('download', 'dog-cutout.png', { timeout: 220_000 });
  expect(page.workers().length).toBeGreaterThan(0);

  await page.clock.fastForward('01:01');
  await expect.poll(() => page.workers().length).toBe(0);

  await page.getByRole('button', { name: 'New image' }).click();
  await samples.nth(2).click();
  await expect(download).toHaveAttribute('download', 'chair-cutout.png', { timeout: 60_000 });
});

test('rejects a file that is not an image', async ({ page }) => {
  await gotoIsolated(page, '/');
  await page.getByLabel('Upload image').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Use a PNG, JPEG, WebP, GIF, BMP or AVIF image.');
});

test('becomes cross-origin isolated after the first load, so the model runs on several threads', async ({ page }) => {
  await gotoIsolated(page, '/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Remove the backgroundfrom any image');
});
