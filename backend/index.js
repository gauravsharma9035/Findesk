import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);


import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import QRCode from 'qrcode';
import { rateLimit } from 'express-rate-limit';

import auth from './middleware/auth.js';
import InvoiceModel from './models/InvoiceModel.js';
import ProfileModel from './models/ProfileModel.js';
import invoiceRoutes from './routes/invoices.js';
import clientRoutes from './routes/clients.js';
import userRoutes from './routes/userRoutes.js';
import profileRoutes from './routes/profile.js';
import emailTemplate from './documents/email.js';
import sendEmail from './utils/sendEmail.js';
import generateInvoicePdf from './utils/generatePdf.js';
import { runOverdueReminders, startOverdueReminderJob } from './jobs/overdueReminders.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logoPath = path.join(__dirname, 'assets', 'logo.png');
const logoDataUri = fs.existsSync(logoPath)
  ? `data:image/png;base64,${fs.readFileSync(logoPath).toString('base64')}`
  : '';

const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '30mb', extended: true }));
app.use(express.urlencoded({ limit: '30mb', extended: true }));
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:3000',
];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use('/invoices', invoiceRoutes);
app.use('/clients', clientRoutes);
app.use('/users', userRoutes);
app.use('/profiles', profileRoutes);

const emailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many email requests, please try again later.' },
});

const buildUpiLink = (upiId, payeeName, amount, invoiceNumber) => {
  if (!upiId || !upiId.trim() || Number(amount) <= 0) return '';
  return `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(payeeName || 'FinDesk')}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent('Invoice ' + (invoiceNumber || ''))}`;
};

const formatNumber = (val) =>
  Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const buildInvoicePayload = (invoice, company, link = '') => {
  const totalAmountReceived = (invoice.paymentRecords || []).reduce(
    (sum, rec) => sum + Number(rec.amountPaid || 0),
    0
  );
  const balanceDue = Number(invoice.total || 0) - totalAmountReceived;

  return {
    name: invoice.client?.name || '',
    address: invoice.client?.address || '',
    phone: invoice.client?.phone || '',
    email: invoice.client?.email || '',
    dueDate: invoice.dueDate,
    date: invoice.createdAt,
    id: invoice.invoiceNumber,
    notes: invoice.notes || '',
    subTotal: formatNumber(invoice.subTotal),
    total: formatNumber(invoice.total),
    type: invoice.type || 'Invoice',
    currency: invoice.currency || '',
    vat: formatNumber(invoice.vat),
    items: invoice.items || [],
    status: invoice.status || 'Unpaid',
    totalAmountReceived: formatNumber(totalAmountReceived),
    balanceDue: formatNumber(balanceDue),
    balanceDueRaw: balanceDue,
    company: {
      ...(company?.toObject ? company.toObject() : company || {}),
      logo: company?.logo || logoDataUri,
    },
    link,
  };
};

// SEND PDF INVOICE VIA EMAIL (authenticated, rate-limited, DB-backed)
app.post('/send-pdf', auth, emailLimiter, async (req, res) => {
  const invoiceId = req.body?.invoiceId || req.body?.id;
  if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
    return res.status(400).json({ message: 'Valid invoiceId is required' });
  }

  try {
    const invoice = await InvoiceModel.findById(invoiceId);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    if (!invoice.creator?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (!invoice.client?.email) {
      return res.status(400).json({ message: 'Client email is missing' });
    }

    if (!invoice.shareToken) {
      invoice.shareToken = crypto.randomBytes(32).toString('hex');
      await invoice.save();
    }

    const company = await ProfileModel.findOne({ userId: req.userId });
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const link = `${frontendUrl}/invoice/${invoice._id}?token=${invoice.shareToken}`;
    const payload = buildInvoicePayload(invoice, company, link);

    let upiQrCode = '';
    if (payload.balanceDueRaw > 0 && company?.upiId) {
      const upiLink = buildUpiLink(
        company.upiId,
        company.businessName || company.name,
        payload.balanceDueRaw,
        invoice.invoiceNumber
      );
      if (upiLink) {
        upiQrCode = await QRCode.toDataURL(upiLink, { width: 150, margin: 1 });
      }
    }

    const pdfBuffer = await generateInvoicePdf({
      ...payload,
      upiQrCode,
      upiId: company?.upiId || '',
    });

    await sendEmail({
      toEmail: invoice.client.email,
      toName: invoice.client?.name || invoice.client.email,
      subject: `Invoice from ${company?.businessName || company?.name || 'FinDesk'}`,
      htmlContent: emailTemplate(payload),
      pdfBuffer,
      filename: 'invoice.pdf',
    });

    return res.sendStatus(200);
  } catch (error) {
    console.error('send-pdf error:', error);
    return res.status(500).json({ message: 'Failed to send invoice PDF' });
  }
});

// CREATE AND RETURN PDF INVOICE IN MEMORY (authenticated, DB-backed)
app.post('/create-pdf', auth, async (req, res) => {
  const invoiceId = req.body?.invoiceId || req.body?.id;
  if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
    return res.status(400).json({ message: 'Valid invoiceId is required' });
  }

  try {
    const invoice = await InvoiceModel.findById(invoiceId);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    if (!invoice.creator?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const company = await ProfileModel.findOne({ userId: req.userId });
    const payload = buildInvoicePayload(invoice, company);

    let upiQrCode = '';
    if (payload.balanceDueRaw > 0 && company?.upiId) {
      const upiLink = buildUpiLink(
        company.upiId,
        company.businessName || company.name,
        payload.balanceDueRaw,
        invoice.invoiceNumber
      );
      if (upiLink) {
        upiQrCode = await QRCode.toDataURL(upiLink, { width: 150, margin: 1 });
      }
    }

    const pdfBuffer = await generateInvoicePdf({
      ...payload,
      upiQrCode,
      upiId: company?.upiId || '',
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="invoice.pdf"',
    });
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('create-pdf error:', error);
    return res.status(500).json({ message: 'Failed to generate invoice PDF' });
  }
});

// SECURED EXTERNAL CRON ENDPOINT (e.g. cron-job.org daily 09:00 IST)
app.post('/api/cron/overdue-reminders', (req, res) => {
  const expectedSecret = process.env.CRON_SECRET;
  const providedSecret = req.headers['x-cron-secret'];

  if (
    !expectedSecret ||
    typeof providedSecret !== 'string' ||
    providedSecret.length !== expectedSecret.length ||
    !crypto.timingSafeEqual(Buffer.from(providedSecret), Buffer.from(expectedSecret))
  ) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  res.status(202).json({ status: 'started' });

  runOverdueReminders().catch((err) => {
    console.error('Cron overdue-reminders error:', err.message);
  });
});

app.get('/', (req, res) => {
  res.send('SERVER IS RUNNING');
});

const DB_URL = process.env.DB_URL;
const PORT = process.env.PORT || 5000;

mongoose
  .connect(DB_URL)
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port: ${PORT}`));
    if (process.env.ENABLE_IN_PROCESS_CRON === 'true') {
      startOverdueReminderJob();
    }
  })
  .catch((error) => console.log(error.message));
