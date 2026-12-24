import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useDocumentMeta } from '../utils/seo';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { SafeImage } from '../components/ui/SafeImage';

const INFO_CONTENT = {
  about: {
    eyebrow: 'The House',
    title: 'About AAVRÉ',
    lead: 'Contemporary Indian wardrobe pieces shaped by heirloom looms and disciplined modern tailoring.',
    image: '/images/campaigns/hero-campaign.jpg',
    sections: [
      {
        heading: 'Design Philosophy',
        body: 'AAVRÉ was conceived as a counterpoint to fleeting trend cycles. Every collection draws on architectural proportion, generous natural drape, and a restrained palette rooted in limestone, obsidian ink, raw ivory, and deep wine.',
      },
      {
        heading: 'Artisanal Lineage',
        body: 'We partner directly with small-scale weaving clusters across Gujarat, Maheshwar, Chanderi, and Bhagalpur. Rather than relegating handloom textiles to heavy occasion wear, we tailor them into crisp shirts, structured Nehru jackets, fluid dresses, and everyday silhouettes.',
      },
      {
        heading: 'Small-Batch Production',
        body: 'Every style is cut in numbered runs at our Mumbai atelier, reducing excess inventory while ensuring fair craftmanship wages and lasting seamwork.',
      },
    ],
  },
  shipping: {
    eyebrow: 'Client Services',
    title: 'Shipping Policy',
    lead: 'Carefully pressed, folded in breathable archival tissue, and dispatched from our Mumbai studio.',
    sections: [
      { heading: 'Domestic Delivery (India)', body: 'Standard courier delivery takes 4–6 business days and is complimentary on all orders above ₹5,000 (₹250 flat fee below ₹5,000). Express air dispatch arrives in 1–2 business days for ₹550.' },
      { heading: 'Processing Window', body: 'In-stock garments dispatch within 24–48 business hours. Orders placed on Sundays or national holidays are processed the next business day.' },
      { heading: 'Demo Environment Notice', body: 'Tracking statuses displayed in this portfolio application follow a simulated fulfilment workflow unless a live courier integration is configured.' },
    ],
  },
  returns: {
    eyebrow: 'Client Services',
    title: 'Return & Exchange Policy',
    lead: 'We want every AAVRÉ silhouette to sit effortlessly in your wardrobe.',
    sections: [
      { heading: '14-Day Window', body: 'Unworn, unwashed garments with original tags intact may be returned or exchanged for another size within 14 days of delivery.' },
      { heading: 'How to Request', body: 'Email concierge@aavre.in with your order reference number and preferred exchange size. Our atelier team arranges doorstep reverse pickup in serviceable pin codes.' },
      { heading: 'Refunds', body: 'Once inspected at our studio, approved refunds are initiated within 5–7 business days to the original payment method.' },
    ],
  },
  privacy: {
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    lead: 'We respect your privacy and handle personal information strictly to fulfil your wardrobe requests.',
    sections: [
      { heading: 'Data Collected', body: 'We collect only the details necessary for order fulfilment, account authentication, and optional newsletter subscriptions.' },
      { heading: 'Security', body: 'Passwords are encrypted using salted bcrypt hashing. Administrative routes are protected with role-based access control.' },
      { heading: 'Portfolio Demonstration', body: 'This application is a commercial portfolio project. Do not enter real sensitive payment credentials.' },
    ],
  },
  terms: {
    eyebrow: 'Legal',
    title: 'Terms & Conditions',
    lead: 'Clear guidelines governing use of the AAVRÉ online boutique.',
    sections: [
      { heading: 'Pricing & Availability', body: 'All prices are listed in Indian Rupees (INR) inclusive of applicable GST unless stated otherwise. All order totals are recalculated server-side against live database records.' },
      { heading: 'Handloom Variation', body: 'Subtle slubs and tonal nuances are inherent signatures of hand-spun khadi, raw silk, and natural-dyed textiles—not defects.' },
    ],
  },
};

const FAQ_ITEMS = [
  { q: 'How do I find my correct size?', a: 'Our tailoring generally favours a relaxed contemporary drape. If you prefer a closer fit on shirts or kurtas, consider sizing down.' },
  { q: 'Are AAVRÉ fabrics genuinely handwoven?', a: 'Yes. Our khadi, Chanderi, Maheshwari, and Bhagalpuri tussar textiles are woven in direct partnership with independent Indian weaver clusters.' },
  { q: 'Do you process real payments on this demo site?', a: 'No. Checkout operates in clearly labelled Demo Checkout mode so you can safely test order creation, validation, and inventory updates.' },
  { q: 'Can I cancel or modify an order?', a: 'Contact concierge@aavre.in within 4 hours of placing an order before it enters dispatch.' },
];

export function InfoPage({ pageKey = 'about' }) {
  const { settings } = useSettings();
  const { showToast } = useToast();
  const [openFaq, setOpenFaq] = useState(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const meta =
    pageKey === 'faq'
      ? { title: 'Frequently Asked Questions' }
      : pageKey === 'contact'
      ? { title: 'Contact Atelier' }
      : { title: INFO_CONTENT[pageKey]?.title || 'About' };

  useDocumentMeta(meta);

  if (pageKey === 'faq') {
    return (
      <div className="py-16 lg:py-24">
        <div className="container-editorial max-w-3xl">
          <p className="label-micro text-burgundy mb-2">Client Services</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian mb-10">Frequently Asked Questions</h1>
          <div className="divide-y divide-border border-y border-border">
            {FAQ_ITEMS.map((item, i) => (
              <div key={i}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  className="w-full py-5 flex items-center justify-between text-left font-serif text-2xl text-obsidian"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && <p className="pb-6 text-sm text-stone leading-relaxed">{item.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (pageKey === 'contact') {
    return (
      <div className="py-16 lg:py-24">
        <div className="container-editorial grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-5 space-y-6">
            <p className="label-micro text-burgundy">Atelier & Concierge</p>
            <h1 className="font-serif text-4xl sm:text-5xl text-obsidian leading-tight">
              Get in touch with our studio.
            </h1>
            <p className="text-sm text-stone leading-relaxed">
              For styling appointments, sizing guidance, bridal or ceremonial enquiries, or order
              assistance.
            </p>
            <div className="space-y-3 pt-4 border-t border-border text-sm text-obsidian">
              <p><span className="label-micro block mb-1">Flagship</span>{settings.contact?.address}</p>
              <p><span className="label-micro block mb-1">Email</span>{settings.contact?.email}</p>
              <p><span className="label-micro block mb-1">Phone</span>{settings.contact?.phone}</p>
              <p><span className="label-micro block mb-1">Hours</span>{settings.contact?.hours}</p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              showToast('Thank you for writing to us. (Demo contact form recorded.)');
              setContactForm({ name: '', email: '', message: '' });
            }}
            className="lg:col-span-7 bg-white border border-border p-8 sm:p-10 space-y-5"
          >
            <h2 className="font-serif text-2xl text-obsidian">Send a Note</h2>
            <div>
              <label className="label-micro block mb-1.5">Name</label>
              <input required value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1.5">Email</label>
              <input type="email" required value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1.5">Message</label>
              <textarea rows={5} required value={contactForm.message} onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })} className="input-editorial" />
            </div>
            <button type="submit" className="btn-primary">Send Message</button>
          </form>
        </div>
      </div>
    );
  }

  const content = INFO_CONTENT[pageKey] || INFO_CONTENT.about;
  return (
    <div className="py-16 lg:py-24">
      <div className="container-editorial max-w-4xl">
        <p className="label-micro text-burgundy mb-2">{content.eyebrow}</p>
        <h1 className="font-serif text-4xl sm:text-6xl text-obsidian leading-tight">{content.title}</h1>
        <p className="mt-4 text-base sm:text-lg text-stone leading-relaxed max-w-2xl">{content.lead}</p>
        {content.image && (
          <div className="mt-10">
            <SafeImage src={content.image} alt={content.title} aspectClass="aspect-[16/9]" />
          </div>
        )}
        <div className="mt-12 space-y-10 border-t border-border pt-10">
          {content.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-serif text-2xl sm:text-3xl text-obsidian mb-3">{sec.heading}</h2>
              <p className="text-sm leading-relaxed text-stone max-w-2xl">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
