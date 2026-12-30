import crypto from 'crypto';
import mongoose from 'mongoose';
import InvoiceModel from '../models/InvoiceModel.js';
import ProfileModel from '../models/ProfileModel.js';
import { sendReminderForInvoice } from '../jobs/overdueReminders.js';

const tokensMatch = (provided, expected) => {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

export const getInvoicesByUser = async (req, res) => {
  try {
    const invoices = await InvoiceModel.find({ creator: req.userId });
    return res.status(200).json({ data: invoices });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getTotalCount = async (req, res) => {
  try {
    const totalCount = await InvoiceModel.countDocuments({ creator: req.userId });
    return res.status(200).json(totalCount);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getInvoices = async (req, res) => {
  try {
    const allInvoices = await InvoiceModel.find({ creator: req.userId }).sort({ _id: -1 });
    return res.status(200).json(allInvoices);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createInvoice = async (req, res) => {
  const invoice = { ...req.body };
  delete invoice._id;
  delete invoice.creator;

  const newInvoice = new InvoiceModel({
    ...invoice,
    creator: [req.userId],
    shareToken: crypto.randomBytes(32).toString('hex'),
  });

  try {
    await newInvoice.save();
    return res.status(201).json(newInvoice);
  } catch (error) {
    return res.status(409).json({ message: error.message });
  }
};

export const getInvoice = async (req, res) => {
  const { id } = req.params;
  const { token } = req.query;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ message: 'No invoice with that id' });
  }

  try {
    const invoice = await InvoiceModel.findById(id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const isOwner = Boolean(req.userId && invoice.creator?.includes(req.userId));
    const hasValidShareToken = Boolean(token && invoice.shareToken && tokensMatch(token, invoice.shareToken));

    if (!isOwner && !hasValidShareToken) {
      return res.status(req.userId ? 403 : 401).json({ message: req.userId ? 'Forbidden' : 'Authentication required' });
    }

    const creatorId = invoice.creator?.[0];
    const creatorProfile = creatorId ? await ProfileModel.findOne({ userId: creatorId }) : null;

    if (isOwner) {
      return res.status(200).json({
        ...invoice.toObject(),
        businessDetails: { data: { data: creatorProfile } },
      });
    }

    const publicInvoice = invoice.toObject();
    delete publicInvoice.creator;
    delete publicInvoice.shareToken;
    const publicProfile = creatorProfile ? creatorProfile.toObject() : null;
    if (publicProfile) {
      delete publicProfile.userId;
    }
    return res.status(200).json({
      ...publicInvoice,
      businessDetails: { data: { data: publicProfile } },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateInvoice = async (req, res) => {
  const { id: _id } = req.params;
  const invoice = { ...req.body };
  delete invoice.creator;
  delete invoice.shareToken;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).json({ message: 'No invoice with that id' });
  }

  try {
    const existing = await InvoiceModel.findById(_id);
    if (!existing) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    if (!existing.creator?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const updatedInvoice = await InvoiceModel.findByIdAndUpdate(
      _id,
      { ...invoice, _id },
      { returnDocument: 'after' }
    );

    return res.json(updatedInvoice);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteInvoice = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ message: 'No invoice with that id' });
  }

  try {
    const existing = await InvoiceModel.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    if (!existing.creator?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await InvoiceModel.findByIdAndDelete(id);
    return res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const sendInvoiceReminder = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ message: 'No invoice with that id' });
  }

  try {
    const invoice = await InvoiceModel.findById(id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    if (!invoice.creator?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const result = await sendReminderForInvoice(invoice);
    return res.status(200).json({
      message: 'Payment reminder sent successfully',
      lastReminderSent: result.lastReminderSent,
      reminderCount: result.reminderCount,
    });
  } catch (error) {
    const statusCode =
      error.message === 'Invoice is already paid' || error.message === 'Client email is missing'
        ? 400
        : 500;
    return res.status(statusCode).json({ message: error.message || 'Failed to send reminder' });
  }
};
