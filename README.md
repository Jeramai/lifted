# Lifted

Removes the background from an image in the browser. The image never leaves the device.

It runs [RMBG-1.4](https://huggingface.co/briaai/RMBG-1.4) by BRIA AI with Transformers.js: WebGPU (fp16) when the GPU supports it, otherwise WebAssembly (q8). The browser downloads the model from Hugging Face on first use and caches it.

## License

The code is MIT. RMBG-1.4 is under the [BRIA RMBG-1.4 license](https://bria.ai/bria-huggingface-model-license-agreement/), which allows non-commercial use only, so Lifted stays free, with no ads and no paid features.

## Sample photos

All four are CC0 (public domain), from Wikimedia Commons:

- `portrait.jpg`: [Stockholm man with headphones](https://commons.wikimedia.org/wiki/File:Stockholm_man_with_headphones_(Unsplash).jpg), by Yingchou Han
- `dog.jpg`: [Labrador Retriever](https://commons.wikimedia.org/wiki/File:Labrador_Retriever_(1210559).jpg), by chiemsee2016 on Pixabay
- `chair.jpg`: [Chair](https://commons.wikimedia.org/wiki/File:Chair_MET_DP157042.jpg), by Lockwood de Forest, The Metropolitan Museum of Art
- `plant.jpg`: [Stevia rebaudiana (potted plant)](https://commons.wikimedia.org/wiki/File:Stevia_rebaudiana_(potted_plant).jpg), by Gabriela F. Ruellan

## Development

```sh
bun install
bun run dev
bun run test && bun run typecheck && bun run lint && bun run build && bun run e2e
bun run example   # regenerate the example and Open Graph images
```
