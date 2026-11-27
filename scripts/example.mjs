import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { AutoConfig, AutoModel, AutoProcessor, RawImage } from '@huggingface/transformers';

const MODEL = 'briaai/RMBG-1.4';
const SAMPLE = 'portrait';
const SHOTS = [
  { file: 'src/app/opengraph-image.jpg', crop: [0, 200, 870, 457], width: 1200, height: 630, type: 'image/jpeg' },
];

const web = new URL('../', import.meta.url);
const jpg = readFileSync(new URL(`public/samples/${SAMPLE}.jpg`, web));

const config = await AutoConfig.from_pretrained(MODEL);
config.model_type = 'custom';
const model = await AutoModel.from_pretrained(MODEL, { config, dtype: 'q8' });
const processor = await AutoProcessor.from_pretrained(MODEL, {
  config: {
    do_normalize: true,
    do_pad: false,
    do_rescale: true,
    do_resize: true,
    image_mean: [0.5, 0.5, 0.5],
    feature_extractor_type: 'ImageFeatureExtractor',
    image_std: [1, 1, 1],
    resample: 2,
    rescale_factor: 0.00392156862745098,
    size: { width: 1024, height: 1024 },
  },
});
const image = await RawImage.fromBlob(new Blob([jpg], { type: 'image/jpeg' }));
const { output } = await model({ input: (await processor(image)).pixel_values });
const mask = await RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(image.width, image.height);
const cutout = await image.clone().putAlpha(mask).toSharp().png().toBuffer();

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, crop, width, height, type } of SHOTS) {
  const url = await page.evaluate(
    async ({ jpg, png, crop, width, height, type }) => {
      const load = (src) =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });
      const [original, cut] = await Promise.all([load(jpg), load(png)]);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(original, ...crop, 0, 0, width, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(width / 2, 0, width / 2, height);
      ctx.clip();
      const cell = Math.round(width / 56);
      for (let y = 0; y < height; y += cell) {
        for (let x = 0; x < width; x += cell) {
          ctx.fillStyle = (x / cell + y / cell) % 2 ? '#e8e8e8' : '#ffffff';
          ctx.fillRect(x, y, cell, cell);
        }
      }
      ctx.drawImage(cut, ...crop, 0, 0, width, height);
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(width / 2 - 2, 0, 4, height);
      return canvas.toDataURL(type, 0.8);
    },
    {
      jpg: `data:image/jpeg;base64,${jpg.toString('base64')}`,
      png: `data:image/png;base64,${cutout.toString('base64')}`,
      crop,
      width,
      height,
      type,
    },
  );
  writeFileSync(new URL(file, web), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
