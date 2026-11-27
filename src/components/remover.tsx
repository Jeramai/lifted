'use client';

import { ArrowCounterClockwiseIcon, DownloadSimpleIcon } from '@phosphor-icons/react';
import { CompareViewer } from '@/components/compare-viewer';
import { LoupeHero } from '@/components/loupe-hero';
import { ProgressCard } from '@/components/progress-card';
import { SampleRow } from '@/components/sample-row';
import { UploadCard } from '@/components/upload-card';
import { useRemove } from '@/hooks/use-remove';
import { useWindowFiles } from '@/hooks/use-window-files';

const cutoutName = (name: string) => `${name.replace(/\.[^./\\]*$/, '') || 'image'}-cutout.png`;

export function Remover() {
  const { state, start, reset, fail } = useRemove();
  const acceptsFiles = state.status === 'idle' || state.status === 'error';
  const onFiles = (files: File[]) => start(files[0]);
  const dragging = useWindowFiles(onFiles, acceptsFiles);

  return (
    <main id="main" aria-label="Remove a background" className="gutter screen">
      {acceptsFiles && (
        <>
          <LoupeHero />
          <div className="touch-none" />
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h1 className="display-title">
              Remove the background
              <br />
              from any image
            </h1>
            <div className="flex flex-wrap items-end gap-4">
              <SampleRow onFile={start} onError={() => fail('sample')} />
              <UploadCard error={state.status === 'error' ? state.message : null} onFiles={onFiles} />
            </div>
          </div>
        </>
      )}

      {!acceptsFiles && <h1 className="sr-only">Remove the background from any image</h1>}

      {state.status === 'working' && (
        <ProgressCard previewUrl={state.previewUrl} stage={state.stage} percent={state.percent} onCancel={reset} />
      )}

      {state.status === 'done' && (
        <>
          <CompareViewer
            originalUrl={state.previewUrl}
            resultUrl={state.resultUrl}
            width={state.width}
            height={state.height}
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button type="button" className="btn btn-ghost" onClick={reset}>
              <ArrowCounterClockwiseIcon size={20} weight="bold" aria-hidden />
              <span className="max-sm:sr-only">New image</span>
            </button>
            <a href={state.resultUrl} download={cutoutName(state.file.name)} className="btn btn-primary">
              <DownloadSimpleIcon size={20} weight="bold" aria-hidden />
              Download PNG
            </a>
          </div>
        </>
      )}

      <p role="status" className="sr-only">
        {state.status === 'done' ? 'Background removed. The PNG is ready to download.' : ''}
      </p>

      {dragging && (
        <div className="drop-overlay" aria-hidden>
          <span>Drop to remove the background</span>
        </div>
      )}
    </main>
  );
}
