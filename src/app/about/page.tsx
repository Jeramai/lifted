import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { OPERATOR } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'About',
  description: 'How Lifted keeps your images private, and the model it uses.',
};

export default function About() {
  return (
    <LegalPage title="About">
      <h2>Privacy</h2>
      <p>
        Lifted removes the background in your browser. Your image never leaves your device, and nobody receives it. The
        site has no accounts, no analytics and no cookies.
      </p>
      <p>
        The first time you remove a background, your browser downloads the AI model from Hugging Face. Hugging Face then
        sees your IP address, as with any download. Your browser keeps the model, so later visits do not download it
        again.
      </p>
      <h2>Model</h2>
      <p>
        Lifted uses{' '}
        <a href="https://huggingface.co/briaai/RMBG-1.4" target="_blank" rel="noopener">
          RMBG-1.4
        </a>{' '}
        by BRIA AI, under the{' '}
        <a href="https://bria.ai/bria-huggingface-model-license-agreement/" target="_blank" rel="noopener">
          BRIA RMBG-1.4 license
        </a>{' '}
        for non-commercial use. Lifted is a free, personal project by {OPERATOR}, with no ads and no paid features.
      </p>
      <p>
        It runs the model with{' '}
        <a href="https://github.com/huggingface/transformers.js" target="_blank" rel="noopener">
          Transformers.js
        </a>{' '}
        and ONNX Runtime Web.
      </p>
    </LegalPage>
  );
}
