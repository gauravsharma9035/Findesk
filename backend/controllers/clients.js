import mongoose from 'mongoose';
import ClientModel from '../models/ClientModel.js';

export const getClient = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ message: 'No client with that id' });
  }

  try {
    const client = await ClientModel.findById(id);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }
    if (!client.userId?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    return res.status(200).json(client);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getClients = async (req, res) => {
  const { page = 1 } = req.query;

  try {
    const LIMIT = 8;
    const startIndex = (Math.max(1, Number(page)) - 1) * LIMIT;

    const total = await ClientModel.countDocuments({ userId: req.userId });
    const clients = await ClientModel.find({ userId: req.userId })
      .sort({ _id: -1 })
      .limit(LIMIT)
      .skip(startIndex);

    return res.json({
      data: clients,
      currentPage: Number(page),
      numberOfPages: Math.ceil(total / LIMIT),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createClient = async (req, res) => {
  const { name, email, phone, address } = req.body;

  const newClient = new ClientModel({
    name,
    email,
    phone,
    address,
    userId: [req.userId],
    createdAt: new Date().toISOString(),
  });

  try {
    await newClient.save();
    return res.status(201).json(newClient);
  } catch (error) {
    return res.status(409).json({ message: error.message });
  }
};

export const updateClient = async (req, res) => {
  const { id: _id } = req.params;
  const { name, email, phone, address } = req.body;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).json({ message: 'No client with that id' });
  }

  try {
    const existing = await ClientModel.findById(_id);
    if (!existing) {
      return res.status(404).json({ message: 'Client not found' });
    }
    if (!existing.userId?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const updatedClient = await ClientModel.findByIdAndUpdate(
      _id,
      { name, email, phone, address, _id },
      { returnDocument: 'after' }
    );

    return res.json(updatedClient);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteClient = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ message: 'No Client with that id' });
  }

  try {
    const existing = await ClientModel.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Client not found' });
    }
    if (!existing.userId?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await ClientModel.findByIdAndDelete(id);
    return res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getClientsByUser = async (req, res) => {
  try {
    const clients = await ClientModel.find({ userId: req.userId });
    return res.json({ data: clients });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
