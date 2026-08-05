'use client';

import { Loader2, Mail, Phone, MapPin, Send } from 'lucide-react';
import Button from '@/components/Button';
import { useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const CONTACT_EMAIL: string = 'sports.ai.mys@gmail.com';
const CONTACT_PHONE: string = '7483012480';
const CONTACT_LOCATION: string = 'Mysore, Karnataka';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<'success' | 'error' | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextFormData = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      subject: formData.subject.trim(),
      message: formData.message.trim(),
    };
    if (nextFormData.name.length < 2) {
      setStatusType('error');
      setStatusMessage('Enter your full name.');
      return;
    }
    if (!emailPattern.test(nextFormData.email)) {
      setStatusType('error');
      setStatusMessage('Enter a valid email address.');
      return;
    }
    if (nextFormData.subject.length < 3) {
      setStatusType('error');
      setStatusMessage('Enter a subject with at least 3 characters.');
      return;
    }
    if (nextFormData.message.length < 10) {
      setStatusType('error');
      setStatusMessage('Enter a message with at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    setStatusType(null);

    try {
      const response = await fetch(`${API_BASE}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextFormData),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to send message');
      }

      setStatusType('success');
      setStatusMessage('Message sent successfully. We will get back to you soon.');
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      setStatusType('error');
      setStatusMessage(error instanceof Error ? error.message : 'Failed to send message');
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    {
      icon: <Mail className="w-6 h-6" />,
      title: 'Email',
      value: CONTACT_EMAIL || 'Official email coming soon',
      link: CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}` : '#',
    },
    {
      icon: <Phone className="w-6 h-6" />,
      title: 'Phone',
      value: CONTACT_PHONE || 'Official phone number coming soon',
      link: CONTACT_PHONE ? `tel:${CONTACT_PHONE.replace(/\s/g, '')}` : '#',
    },
    {
      icon: <MapPin className="w-6 h-6" />,
      title: 'Location',
      value: CONTACT_LOCATION || 'Official address coming soon',
      link: CONTACT_LOCATION ? `https://maps.google.com/?q=${encodeURIComponent(CONTACT_LOCATION)}` : '#',
    },
  ];

  return (
    <main>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Contact SportsAI
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Questions about AI analysis, athlete profiles, uploads, or partnerships? Our team is ready to help.
          </p>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-8">Send us a Message</h2>
              <p className="text-gray-600 mb-6">
                Send a quick note here and it will be delivered to our SportsAI email inbox.
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
                {statusMessage && (
                  <div
                    className={`rounded-lg border px-4 py-3 text-sm ${
                      statusType === 'success'
                        ? 'border-green-200 bg-green-50 text-green-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    {statusMessage}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition"
                    placeholder="Your name"
                    required
                    minLength={2}
                    maxLength={80}
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition"
                    placeholder="your@email.com"
                    required
                    maxLength={120}
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) =>
                      setFormData({ ...formData, subject: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition"
                    placeholder="How can we help?"
                    required
                    minLength={3}
                    maxLength={120}
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message
                  </label>
                  <textarea
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition resize-none"
                    rows={6}
                    placeholder="Your message..."
                    required
                    minLength={10}
                    maxLength={1000}
                    disabled={isSubmitting}
                  ></textarea>
                </div>

                <Button type="submit" size="lg" variant="primary" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            </div>

            {/* Contact Info */}
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-8">
                Our Information
              </h2>

              <div className="space-y-8 mb-12">
                {contactInfo.map((info, index) => (
                  <a
                    key={index}
                    href={info.link}
                    className="flex items-start gap-4 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl hover:shadow-lg transition"
                  >
                    <div className="text-blue-600 flex-shrink-0 mt-1">
                      {info.icon}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {info.title}
                      </h3>
                      <p className="text-gray-600 mt-1">{info.value}</p>
                    </div>
                  </a>
                ))}
              </div>

              <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-8 rounded-xl text-white">
                <h3 className="text-xl font-semibold mb-4">SportsAI Support</h3>
                <div className="space-y-2 text-blue-100">
                  <p>Company: SportsAI</p>
                  <p>Focus: AI-powered sports talent assessment and performance analysis</p>
                  <p>Monday - Friday: 9:00 AM - 6:00 PM IST</p>
                  <p>Saturday: 10:00 AM - 4:00 PM IST</p>
                  <p>Sunday: Closed</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">
            Frequently Asked Questions
          </h2>

          <div className="space-y-6">
            {[
              {
                q: 'Is SportsAI really free?',
                a: 'Yes, SportsAI is completely free for all athletes. We believe talent assessment should be accessible to everyone.',
              },
              {
                q: 'Which sports are supported?',
                a: 'We support 50+ sports including cricket, football, basketball, tennis, badminton, and many more.',
              },
              {
                q: 'How long does video analysis take?',
                a: 'Analysis typically completes within 2-5 minutes of uploading your video.',
              },
              {
                q: 'Can I connect with coaches?',
                a: 'Yes, you can find and connect with professional coaches on our platform.',
              },
            ].map((faq, idx) => (
              <div
                key={idx}
                className="bg-white p-6 rounded-lg border-l-4 border-blue-600"
              >
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {faq.q}
                </h3>
                <p className="text-gray-600">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
