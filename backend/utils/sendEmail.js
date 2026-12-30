const BREVO_EMAIL_URL = 'https://api.brevo.com/v3/smtp/email';

export const sendEmail = async ({
  toEmail,
  toName,
  subject,
  htmlContent,
  pdfBuffer,
  filename = 'invoice.pdf',
}) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.SENDER_EMAIL;
  const senderName = process.env.SENDER_NAME || 'Findesk';

  if (!apiKey) {
    throw new Error('BREVO_API_KEY is not configured');
  }
  if (!senderEmail) {
    throw new Error('SENDER_EMAIL is not configured');
  }
  if (!toEmail) {
    throw new Error('Recipient email (toEmail) is required');
  }

  const payload = {
    sender: { name: senderName, email: senderEmail },
    replyTo: { email: senderEmail },
    to: [{ email: toEmail, name: toName || toEmail }],
    subject,
    htmlContent,
  };

  if (pdfBuffer) {
    payload.attachment = [
      {
        name: filename,
        content: pdfBuffer.toString('base64'),
      },
    ];
  }

  const res = await fetch(BREVO_EMAIL_URL, {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Brevo API error (${res.status}): ${errorBody}`);
  }

  return res.json();
};

export default sendEmail;
