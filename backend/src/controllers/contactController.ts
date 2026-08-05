import { Request, Response } from 'express';
import { sendEmail } from '../config/email.js';

interface ContactBody {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const sendContactMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name = '', email = '', subject = '', message = '' } = req.body as ContactBody;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedSubject || !trimmedMessage) {
      res.status(400).json({ success: false, message: 'All fields are required' });
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      res.status(400).json({ success: false, message: 'Please enter a valid email address' });
      return;
    }

    if (
      trimmedName.length < 2 ||
      trimmedName.length > 80 ||
      trimmedEmail.length > 120 ||
      trimmedSubject.length < 3 ||
      trimmedSubject.length > 120 ||
      trimmedMessage.length < 10 ||
      trimmedMessage.length > 1000
    ) {
      res.status(400).json({
        success: false,
        message: 'Please check the field lengths and try again',
      });
      return;
    }

    const recipient = process.env.CONTACT_EMAIL || 'sports.AI.mys@gmail.com';
    const html = `
      <h2>New SportsAI Contact Message</h2>
      <p><strong>Name:</strong> ${escapeHtml(trimmedName)}</p>
      <p><strong>Email:</strong> ${escapeHtml(trimmedEmail)}</p>
      <p><strong>Subject:</strong> ${escapeHtml(trimmedSubject)}</p>
      <p><strong>Message:</strong></p>
      <p>${escapeHtml(trimmedMessage).replace(/\n/g, '<br/>')}</p>
    `;

    const sent = await sendEmail(recipient, `SportsAI Contact: ${trimmedSubject}`, html);

    if (!sent) {
      res.status(503).json({
        success: false,
        message: 'Email sending is not configured yet. Add SMTP_USER and SMTP_PASSWORD in backend/.env.',
      });
      return;
    }

    res.status(200).json({ success: true, message: 'Message sent successfully' });
  } catch (error) {
    console.error('Contact message error:', error);
    res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};
