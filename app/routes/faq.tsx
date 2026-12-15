import type {Route} from './+types/faq';
import {useState} from 'react';
import {Link} from 'react-router';
import {breadcrumbJsonLd, getOrigin, seoMeta} from '~/lib/seo';

type FaqSection = {
  id: string;
  heading: string;
  items: Array<{question: string; answer: string}>;
};

/**
 * Single source of truth for the FAQ. Rendered on the page and emitted as
 * FAQPage structured data, so search engines and AI assistants see the same
 * answers customers do.
 */
const FAQ_SECTIONS: FaqSection[] = [
  {
    id: 'shipping',
    heading: 'Shipping & Delivery',
    items: [
      {
        question: 'How long will it take for my order to arrive?',
        answer:
          'We start processing your order as soon as it is received. Each piece can take up to 10 days to produce before it ships, so please allow 2 to 3 weeks for delivery. Expedited shipping options are available at checkout.',
      },
      {
        question: 'Do you ship internationally?',
        answer:
          'Yes, we ship worldwide. International shipping rates and delivery times vary by destination and are calculated at checkout.',
      },
      {
        question: 'Can I track my order?',
        answer:
          'Once your order ships, you will receive a confirmation email containing your tracking number and a link to monitor your shipment’s progress.',
      },
    ],
  },
  {
    id: 'care',
    heading: 'Jewelry Care & Materials',
    items: [
      {
        question: 'What metals and materials do you use?',
        answer:
          'Our pieces are crafted using high-quality, ethically sourced materials, including 14k solid gold, gold-filled, sterling silver, and lab-grown or natural gemstones. Each product page details the specific materials used.',
      },
      {
        question: 'How should I care for my jewelry?',
        answer:
          'To maintain your jewelry’s shine, we recommend removing pieces before swimming, exercising, or applying lotions and perfumes. Store them in a dry jewelry box or pouch when not in use.',
      },
    ],
  },
  {
    id: 'sizing',
    heading: 'Sizing & Customization',
    items: [
      {
        question: 'How do I find my ring size?',
        answer:
          'You can check our downloadable Ring Sizing Guide on our site, or visit a local jeweler for a professional measurement. Most of our rings are available in standard whole and half sizes.',
      },
      {
        question: 'Do you offer custom designs or engravings?',
        answer:
          'Yes! We offer custom engraving on select pieces. For bespoke or custom design inquiries, please contact our support team directly.',
      },
    ],
  },
  {
    id: 'returns',
    heading: 'Returns & Exchanges',
    items: [
      {
        question: 'What is your return policy?',
        answer:
          'We accept unworn, undamaged items in their original packaging within 10 days of delivery for a full refund or exchange. Customized and personalized items are final sale.',
      },
      {
        question: 'How do I start a return?',
        answer:
          'Visit our online returns portal to generate a prepaid shipping label and initiate your return or exchange request.',
      },
    ],
  },
];

export const meta: Route.MetaFunction = ({matches}) => {
  const origin = getOrigin(matches);
  return seoMeta({
    matches,
    title: 'Frequently Asked Questions',
    description:
      'Shipping, jewelry care, materials, ring sizing, custom designs and returns: answers to the most common questions about Jewels by Tulz.',
    path: '/faq',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQ_SECTIONS.flatMap((section) =>
          section.items.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {'@type': 'Answer', text: item.answer},
          })),
        ),
      },
      breadcrumbJsonLd(origin, [{name: 'FAQ', path: '/faq'}]),
    ],
  });
};

function FAQItem({
  id,
  question,
  answer,
}: {
  id: string;
  question: React.ReactNode;
  answer: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="faq-qa">
      <button
        className="faq-question"
        aria-expanded={open}
        aria-controls={`${id}-answer`}
        id={`${id}-question`}
        onClick={() => setOpen((o) => !o)}
        type="button"
      >
        {question}
        <span className="faq-chevron" aria-hidden="true">
          {open ? '▲' : '▼'}
        </span>
      </button>
      <div className="faq-answer" id={`${id}-answer`} hidden={!open}>
        <p>{answer}</p>
      </div>
    </div>
  );
}

export default function Faq() {
  return (
    <article className="faq-page">
      <header className="faq-hero" aria-labelledby="faq-hero-heading">
        <div className="faq-hero-copy">
          <h1 id="faq-hero-heading">Frequently Asked Questions</h1>
          <p className="faq-lead">
            Shipping, materials, sizing, and returns — everything you need to know before you order.
          </p>
          <Link className="faq-action" to="/collections/all">
            Browse the collection
          </Link>
        </div>
      </header>

      {FAQ_SECTIONS.map((section) => (
        <section
          key={section.id}
          className="faq-section"
          aria-labelledby={`faq-${section.id}-heading`}
        >
          <div className="faq-section-copy">
            <h2 id={`faq-${section.id}-heading`}>{section.heading}</h2>
            <div className="faq-qa-list">
              {section.items.map((item, i) => (
                <FAQItem
                  key={item.question}
                  id={`faq-${section.id}-${i + 1}`}
                  question={item.question}
                  answer={item.answer}
                />
              ))}
            </div>
          </div>
        </section>
      ))}

      <div className="faq-closeout">
        <Link className="faq-contact-button" to="/contact">
          Contact Us
        </Link>
      </div>
    </article>
  );
}
