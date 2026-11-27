import { Remover } from '@/components/remover';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

const STEPS = [
  'Drop an image on this page, paste it, or select Upload image.',
  'Lifted finds the subject in your browser. Your image stays on your device.',
  'Compare the result with the original, then download the PNG.',
];

const FAQS = [
  {
    question: 'Is it free?',
    answer: 'Yes. There is no account, no watermark and no limit on the number of images.',
  },
  {
    question: 'Does my image leave my device?',
    answer:
      'No. The AI model runs in your browser. The first visit downloads the model once, and your browser keeps it for the next visit.',
  },
  {
    question: 'Which images work best?',
    answer:
      'Photos with one clear subject, for example a person, a pet or a product. PNG, JPEG, WebP, GIF, BMP and AVIF files up to 25 MB.',
  },
];

const schema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
};

export default function Home() {
  return (
    <>
      <div className="app">
        <SiteHeader />
        <Remover />
      </div>
      <section className="gutter" aria-labelledby="how-to">
        <div className="copy">
          <h2 id="how-to">How to remove a background</h2>
          <ol>
            {STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <h2>Questions</h2>
          {FAQS.map(({ question, answer }) => (
            <div key={question} className="contents">
              <h3>{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </div>
      </section>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </>
  );
}
