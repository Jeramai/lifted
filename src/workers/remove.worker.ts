import { AutoConfig, AutoModel, AutoProcessor, env, RawImage, type PreTrainedModel, type Processor } from '@huggingface/transformers';
import type { WorkerEvent, WorkerRequest } from '@/lib/formats';
import { hasFastGpu } from '@/lib/gpu';

const MODEL = 'briaai/RMBG-1.4';
env.allowLocalModels = false;
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = {
    mjs: new URL('onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs', import.meta.url).href,
    wasm: new URL('onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm', import.meta.url).href,
  };
}

// The repo's preprocessor_config.json names no processor class Transformers.js knows.
const PREPROCESSOR = {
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
};

type Remover = { model: PreTrainedModel; processor: Processor };

function post(event: WorkerEvent, transfer: Transferable[] = []) {
  self.postMessage(event, { transfer });
}

const files = new Map<string, { loaded: number; total: number }>();
let downloaded = 0;

function onProgress(info: { status: string; file?: string; loaded?: number; total?: number }) {
  if (info.status !== 'progress' || !info.file || !info.total) return;
  files.set(info.file, { loaded: info.loaded ?? 0, total: info.total });
  let loaded = 0;
  let total = 0;
  for (const file of files.values()) {
    loaded += file.loaded;
    total += file.total;
  }
  downloaded = Math.round((loaded / total) * 100);
  post({ type: 'progress', stage: 'download', percent: downloaded });
}

async function loadModel() {
  const config = await AutoConfig.from_pretrained(MODEL);
  // The config claims Segformer, but the graph is BRIA's own; 'custom' loads it as a plain model.
  config.model_type = 'custom';
  const options = { config, progress_callback: onProgress };
  if (await hasFastGpu()) {
    try {
      return await AutoModel.from_pretrained(MODEL, { ...options, device: 'webgpu', dtype: 'fp16' });
    } catch {
      // A GPU that reports f16 can still fail to build the session; the CPU path always works.
    }
  }
  return AutoModel.from_pretrained(MODEL, { ...options, device: 'wasm', dtype: 'q8' });
}

async function load(): Promise<Remover> {
  const [model, processor] = await Promise.all([
    loadModel(),
    AutoProcessor.from_pretrained(MODEL, { config: PREPROCESSOR }),
  ]);
  return { model, processor };
}

let remover: Promise<Remover> | null = null;
let ready = false;

function loaded() {
  remover ??= load().then(
    (value) => {
      ready = true;
      return value;
    },
    (error) => {
      remover = null;
      throw error;
    },
  );
  return remover;
}

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  if (!('bytes' in data)) {
    loaded().catch(() => {});
    return;
  }
  try {
    // A job that arrives during a warm-up load picks up its progress from here.
    if (!ready) post({ type: 'progress', stage: 'download', percent: downloaded });
    const { model, processor } = await loaded();
    const image = await RawImage.fromBlob(new Blob([data.bytes], { type: data.type })).catch(() => {
      throw new Error('unsupported_image');
    });
    post({ type: 'progress', stage: 'remove', percent: null });
    const { pixel_values } = await processor(image);
    const { output } = await model({ input: pixel_values });
    const mask = await RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(image.width, image.height);
    const cutout = image.clone().putAlpha(mask);
    const png = await (await cutout.toBlob('image/png')).arrayBuffer();
    post({ type: 'result', png, width: cutout.width, height: cutout.height }, [png]);
  } catch (error) {
    const code = error instanceof Error && error.message === 'unsupported_image' ? 'unsupported_image' : 'failed';
    post({ type: 'error', code });
  }
};
