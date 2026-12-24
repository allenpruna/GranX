import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Button } from '../components/Button';
import { Input } from '../components/Input';

const CATEGORIES = [
  'Repair Request',
  'Warranty Inquiry',
  'Service Center Inquiry',
  'Product Technical Support',
  'Order Assistance',
  'Other Concerns',
];

const FAQS_DEFAULT = [
  { q: 'Are all smartphones sold on this website authentic?', a: 'Yes. Every device is sourced directly from manufacturers or authorized distributors and ships with official packaging and warranty documentation.' },
  { q: 'How long is the warranty period?', a: 'All new smartphones include a 12-month manufacturer warranty. Select products offer extended warranty options at checkout.' },
  { q: 'How can I request a repair?', a: 'Submit a Repair Request through this form with your order number and device details. Our team will respond with service-center options and shipping instructions.' },
  { q: 'Where can I find your authorized service centers?', a: 'Authorized service centers are listed by our support team after you submit a Service Center Inquiry, or you can contact customer support for the nearest location.' },
  { q: 'How can I track my order?', a: 'Sign in to your Account Dashboard and open any order to view its status and estimated delivery date.' },
  { q: 'Can I cancel or return my order?', a: 'Orders can be cancelled while in Pending status from your Account Dashboard. Returns are accepted within 14 days of delivery for unused devices in original packaging.' },
  { q: 'What payment methods are accepted?', a: 'We accept Cash on Delivery, Manual Bank Transfer, and Manual E-Wallet Payment. Orders are processed after payment confirmation for non-COD methods.' },
];

export default function Support() {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [faqs, setFaqs] = useState<{ id: string; question: string; answer: string }[]>(FAQS_DEFAULT.map((f, i) => ({ id: `default-${i}`, question: f.q, answer: f.a })));
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: '',
    category: 'Order Assistance',
    model: '',
    orderNumber: '',
    subject: '',
    description: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ ticketNo: string } | null>(null);

  useEffect(() => {
    api.get('faqs').then((d: any) => {
      if (d.faqs?.length) setFaqs(d.faqs.map((f: any) => ({ id: f.id, question: f.question, answer: f.answer })));
    }).catch(() => {});
  }, []);

  const handleChange = useCallback((k: string, v: string) => {
    setForm((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  }, []);

  const handleSubmit = useCallback(async (evt: React.FormEvent) => {
    evt.preventDefault();
    const e: Record<string, string> = {};
    if (!form.name) e.name = 'Full name is required';
    if (!form.email) e.email = 'Email is required';
    if (!form.phone) e.phone = 'Contact number is required';
    if (!form.subject) e.subject = 'Subject is required';
    if (!form.description || form.description.length < 10) e.description = 'Please provide a detailed description';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSubmitting(true);
    try {
      const d: any = await api.post('/support', {
        name: form.name, email: form.email, phone: form.phone, category: form.category,
        model: form.model || undefined, orderNumber: form.orderNumber || undefined,
        subject: form.subject, description: form.description,
      });
      setSubmitted({ ticketNo: d.ticketNo });
      setForm({ name: form.name, email: form.email, phone: '', category: 'Order Assistance', model: '', orderNumber: '', subject: '', description: '' });
      notify('Support request submitted.', 'success');
    } catch (err: any) {
      notify(err.message || 'Unable to submit request', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [form, notify]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 lg:px-8">
      <section className="mb-16">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-brand-text mb-4">Need help?</h2>
          <p className="text-brand-muted text-lg max-w-xl mx-auto">
            Having trouble with an order or device? Submit a request below, or browse our frequently asked questions.
          </p>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 space-y-8">
          {submitted ? (
            <div className="rounded-3xl border border-brand-accent/30 bg-brand-accent/5 p-8 md:p-12">
              <div className="flex items-start gap-4 mb-6">
                <span className="text-brand-accent text-3xl">✔</span>
                <div>
                  <h3 className="text-xl font-bold text-brand-text mb-2">Request received</h3>
                  <p className="text-sm text-brand-muted">Your support ticket reference is <span className="font-mono text-brand-accent">{submitted.ticketNo}</span>. Keep it for future correspondence.</p>
                </div>
              </div>
              <p className="text-brand-muted">We’ll review your request and reply by email as soon as possible.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="rounded-3xl border border-brand-border bg-brand-panel p-6 md:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Input label="Full name" error={errors.name} required value={form.name} onChange={(e) => handleChange('name', e.target.value)} />
                <Input label="Email address" error={errors.email} required type="email" value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Input label="Contact number" error={errors.phone} required value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} />
                <div>
                  <p className="label">Support category</p>
                  <select value={form.category} onChange={(e) => handleChange('category', e.target.value)} className="input w-full">
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <Input label="Phone model (optional)" value={form.model} onChange={(e) => handleChange('model', e.target.value)} />
              <Input label="Order number (optional)" value={form.orderNumber} onChange={(e) => handleChange('orderNumber', e.target.value)} />
              <Input label="Subject" error={errors.subject} required value={form.subject} onChange={(e) => handleChange('subject', e.target.value)} />
              <div>
                <p className="label">Detailed description</p>
                <textarea
                  className="input w-full min-h-[140px] resize-y"
                  value={form.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                />
                {errors.description && <p className="mt-1 text-xs text-rose-400">{errors.description}</p>}
              </div>
              <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                {submitting ? 'Submitting…' : 'Submit request'}
              </Button>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 space-y-8">
          <div>
            <h3 className="text-xl font-bold text-brand-text mb-4">Frequently asked questions</h3>
            <p className="text-brand-muted text-sm">Answers are maintained by our administrators.</p>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div key={faq.id} className="rounded-2xl border border-brand-border bg-brand-panel overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold text-brand-text hover:bg-white/5 transition-colors"
                >
                  {faq.question}
                  <span className={`${openFaq === faq.id ? 'rotate-180' : ''} transition-transform`}>▾</span>
                </button>
                {openFaq === faq.id && (
                  <div className="px-5 pb-5 text-brand-muted text-sm leading-relaxed border-t border-brand-border/50">{faq.answer}</div>
                )}
              </div>
            ))}
          </div>
          <div className="rounded-3xl border border-brand-border bg-brand-black/30 p-6 md:p-8">
            <h4 className="font-semibold text-brand-text mb-3">Need more help?</h4>
            <p className="text-sm text-brand-muted mb-6">Log in to view or update your support tickets.</p>
            <Link to="/account" className="btn-secondary w-full text-center">Go to account</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
