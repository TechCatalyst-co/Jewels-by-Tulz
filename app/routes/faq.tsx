import type {Route} from './+types/faq';
import {useState} from 'react';
import {Link} from 'react-router';

export const meta: Route.MetaFunction = () => [
  {title: 'Frequently Asked Questions | Jewels by Tulz'},
  {
    name: 'description',
    content:
      'Shipping, jewelry care, sizing, and returns — answers to the most common questions about Jewels by Tulz.',
  },
];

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
      <div
        className="faq-answer"
        id={`${id}-answer`}
        hidden={!open}
      >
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

      <section className="faq-section" aria-labelledby="faq-shipping-heading">
        <div className="faq-section-copy">
          <h2 id="faq-shipping-heading">Shipping &amp; Delivery</h2>
          <div className="faq-qa-list">
            <FAQItem
              id="faq-shipping-1"
              question="How long will it take for my order to arrive?"
              answer={
                <>
                  Standard domestic orders typically ship within 1 to 3 business days and arrive within
                  3 to 5 business days. Expedited shipping options are available at checkout.
                </>
              }
            />
            <FAQItem
              id="faq-shipping-2"
              question="Do you ship internationally?"
              answer={
                <>
                  Yes, we ship worldwide. International shipping rates and delivery times vary by
                  destination and are calculated at checkout.
                </>
              }
            />
            <FAQItem
              id="faq-shipping-3"
              question="Can I track my order?"
              answer={
                <>
                  Once your order ships, you will receive a confirmation email containing your tracking
                  number and a link to monitor your shipment&rsquo;s progress.
                </>
              }
            />
          </div>
        </div>
      </section>

      <section className="faq-section" aria-labelledby="faq-care-heading">
        <div className="faq-section-copy">
          <h2 id="faq-care-heading">Jewelry Care &amp; Materials</h2>
          <div className="faq-qa-list">
            <FAQItem
              id="faq-care-1"
              question="What metals and materials do you use?"
              answer={
                <>
                  Our pieces are crafted using high-quality, ethically sourced materials, including
                  14k solid gold, gold-filled, sterling silver, and lab-grown or natural gemstones.
                  Each product page details the specific materials used.
                </>
              }
            />
            <FAQItem
              id="faq-care-2"
              question="How should I care for my jewelry?"
              answer={
                <>
                  To maintain your jewelry&rsquo;s shine, we recommend removing pieces before swimming,
                  exercising, or applying lotions and perfumes. Store them in a dry jewelry box or pouch
                  when not in use.
                </>
              }
            />
          </div>
        </div>
      </section>

      <section className="faq-section" aria-labelledby="faq-sizing-heading">
        <div className="faq-section-copy">
          <h2 id="faq-sizing-heading">Sizing &amp; Customization</h2>
          <div className="faq-qa-list">
            <FAQItem
              id="faq-sizing-1"
              question="How do I find my ring size?"
              answer={
                <>
                  You can check our downloadable Ring Sizing Guide on our site, or visit a local jeweler
                  for a professional measurement. Most of our rings are available in standard whole and
                  half sizes.
                </>
              }
            />
            <FAQItem
              id="faq-sizing-2"
              question="Do you offer custom designs or engravings?"
              answer={
                <>
                  Yes! We offer custom engraving on select pieces. For bespoke or custom design
                  inquiries, please contact our support team directly.
                </>
              }
            />
          </div>
        </div>
      </section>

      <section className="faq-section" aria-labelledby="faq-returns-heading">
        <div className="faq-section-copy">
          <h2 id="faq-returns-heading">Returns &amp; Exchanges</h2>
          <div className="faq-qa-list">
            <FAQItem
              id="faq-returns-1"
              question="What is your return policy?"
              answer={
                <>
                  We accept unworn, undamaged items in their original packaging within 30 days of
                  delivery for a full refund or exchange. Customized and personalized items are final
                  sale.
                </>
              }
            />
            <FAQItem
              id="faq-returns-2"
              question="How do I start a return?"
              answer={
                <>
                  Visit our online returns portal to generate a prepaid shipping label and initiate your
                  return or exchange request.
                </>
              }
            />
          </div>
        </div>
      </section>

      <div className="faq-closeout">
        <button className="faq-contact-button" type="button">
          Contact Us
        </button>
      </div>
    </article>
  );
}
