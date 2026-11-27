import { ACCEPTED_TYPES, MAX_UPLOAD_BYTES, type Stage, type WorkerEvent, type WorkerRequest } from '@/lib/formats';

// The first run downloads the model, so only a job whose progress stops is ended.
const STALL_TIMEOUT_MS = 90_000;

export type Progress = { stage: Stage; percent: number | null };
export type JobResult = { png: Blob; width: number; height: number };

export class JobError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export function fileProblem(file: File) {
  if (file.type && !ACCEPTED_TYPES.includes(file.type)) return 'unsupported_image';
  if (file.size > MAX_UPLOAD_BYTES) return 'too_large';
  return null;
}

export function createWorker() {
  return new Worker(new URL('../workers/remove.worker.ts', import.meta.url), { type: 'module' });
}

export function runJob(worker: Worker, file: File, onProgress: (progress: Progress) => void): Promise<JobResult> {
  return new Promise((resolve, reject) => {
    let timer = setTimeout(() => reject(new JobError('timeout')), STALL_TIMEOUT_MS);
    const settle = () => clearTimeout(timer);

    worker.onerror = () => {
      settle();
      reject(new JobError('failed'));
    };
    worker.onmessage = ({ data }: MessageEvent<WorkerEvent>) => {
      if (data.type === 'progress') {
        clearTimeout(timer);
        timer = setTimeout(() => reject(new JobError('timeout')), STALL_TIMEOUT_MS);
        onProgress(data);
        return;
      }
      settle();
      if (data.type === 'error') return reject(new JobError(data.code));
      resolve({ png: new Blob([data.png], { type: 'image/png' }), width: data.width, height: data.height });
    };

    file.arrayBuffer().then(
      (bytes) => {
        const request: WorkerRequest = { bytes, type: file.type };
        worker.postMessage(request, [request.bytes]);
      },
      () => {
        settle();
        reject(new JobError('failed'));
      },
    );
  });
}

export function jobErrorCode(error: unknown) {
  return error instanceof JobError ? error.code : 'failed';
}
