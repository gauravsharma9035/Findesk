import crypto from 'crypto';
import cron from 'node-cron';
import InvoiceModel from '../models/InvoiceModel.js';
import ProfileModel from '../models/ProfileModel.js';
import reminderEmail from '../documents/reminderEmail.js';
import sendEmail from '../utils/sendEmail.js';

export const sendReminderForInvoice = async (invoice) => {
  const totalAmountReceived = (invoice.paymentRecords || []).reduce(
    (sum, rec) => sum + Number(rec.amountPaid || 0),
    0
  );
  const balanceDue = Number(invoice.total || 0) - totalAmountReceived;

  if (balanceDue <= 0) {
    throw new Error('Invoice is already paid');
  }
  if (!invoice.client?.email) {
    throw new Error('Client email is missing');
  }

  if (!invoice.shareToken) {
    invoice.shareToken = crypto.randomBytes(32).toString('hex');
  }

  const creatorId = invoice.creator?.[0];
  const company = creatorId ? await ProfileModel.findOne({ userId: creatorId }) : null;

  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  const link = `${frontendUrl}/invoice/${invoice._id}?token=${invoice.shareToken}`;

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysOverdue = invoice.dueDate
    ? Math.max(0, Math.floor((Date.now() - new Date(invoice.dueDate).getTime()) / msPerDay))
    : 0;

  const formattedBalance = `${invoice.currency ? `${invoice.currency} ` : ''}${balanceDue.toLocaleString('en-US')}`;
  const companyName = company?.businessName || company?.name || 'FinDesk';

  const html = reminderEmail({
    dueDate: invoice.dueDate,
    balanceDue: formattedBalance,
    company: company || {},
    link,
    id: invoice.invoiceNumber,
    daysOverdue,
  });

  await sendEmail({
    toEmail: invoice.client.email,
    toName: invoice.client?.name || invoice.client.email,
    subject: `Payment Reminder: Invoice #${invoice.invoiceNumber} from ${companyName}`,
    htmlContent: html,
  });

  invoice.lastReminderSent = new Date();
  invoice.reminderCount = (invoice.reminderCount || 0) + 1;
  await invoice.save();

  return {
    lastReminderSent: invoice.lastReminderSent,
    reminderCount: invoice.reminderCount,
  };
};

export const runOverdueReminders = async () => {
  const threeDaysAgo = new Date(Date.now() - 72 * 60 * 60 * 1000);
  const overdueInvoices = await InvoiceModel.find({
    status: { $ne: 'Paid' },
    autoReminders: { $ne: false },
    dueDate: { $lt: new Date() },
    'client.email': { $exists: true, $ne: '' },
    $or: [
      { lastReminderSent: { $exists: false } },
      { lastReminderSent: null },
      { lastReminderSent: { $lt: threeDaysAgo } },
    ],
  });

  for (const invoice of overdueInvoices) {
    try {
      await sendReminderForInvoice(invoice);
    } catch (err) {
      console.error(`Failed to send reminder for invoice ${invoice._id}:`, err.message);
    }
  }
};

export const startOverdueReminderJob = () => {
  cron.schedule(
    '0 9 * * *',
    async () => {
      try {
        await runOverdueReminders();
      } catch (err) {
        console.error('Overdue reminder job error:', err.message);
      }
    },
    { timezone: 'Asia/Kolkata' }
  );

  console.log('Overdue reminder cron job scheduled (daily 09:00 IST)');
};
