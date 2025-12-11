import sgMail from '@sendgrid/mail';

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const SENDGRID_FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL;

// Only warn at startup, don't crash - email will fail when actually used if not configured
if (!SENDGRID_API_KEY) {
  console.warn('⚠️ SendGrid API Key is not set - email functionality will be disabled');
}

if (!SENDGRID_FROM_EMAIL) {
  console.warn('⚠️ SendGrid sender email is not set - email functionality will be disabled');
}

if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
}

interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string; // Optional HTML content
}

export const sendEmail = async (options: EmailOptions): Promise<void> => {
  if (!SENDGRID_API_KEY || !SENDGRID_FROM_EMAIL) {
    console.warn('⚠️ Email not sent - SendGrid is not configured. Would have sent to:', options.to);
    return;
  }

  const msg = {
    to: options.to,
    from: SENDGRID_FROM_EMAIL, // Use the verified sender email
    subject: options.subject,
    text: options.text,
    html: options.html || options.text, // Fallback to text if HTML is not provided
  };

  try {
    await sgMail.send(msg);
    console.log('Email sent successfully!');
  } catch (error: any) {
    console.error('Error sending email:', error);
    if (error.response) {
      console.error(error.response.body);
    }
    throw new Error('Failed to send email.');
  }
};