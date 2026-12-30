import mongoose from 'mongoose';
import ProfileModel from '../models/ProfileModel.js';

export const getProfiles = async (req, res) => {
  try {
    const allProfiles = await ProfileModel.find({ userId: req.userId }).sort({ _id: -1 });
    return res.status(200).json(allProfiles);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getProfile = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ message: 'No profile with that id' });
  }

  try {
    const profile = await ProfileModel.findById(id);
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    if (!profile.userId?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    return res.status(200).json(profile);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createProfile = async (req, res) => {
  const {
    name,
    email,
    phoneNumber,
    businessName,
    contactAddress,
    paymentDetails,
    upiId,
    logo,
    website,
  } = req.body;

  const newProfile = new ProfileModel({
    name,
    email,
    phoneNumber,
    businessName,
    contactAddress,
    paymentDetails,
    upiId,
    logo,
    website,
    userId: [req.userId],
  });

  try {
    const existingUser = await ProfileModel.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'Profile already exist' });
    }
    await newProfile.save();
    return res.status(201).json(newProfile);
  } catch (error) {
    return res.status(409).json({ message: error.message });
  }
};

export const getProfilesByUser = async (req, res) => {
  try {
    const profile = await ProfileModel.findOne({ userId: req.userId });
    return res.json({ data: profile });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getProfilesBySearch = async (req, res) => {
  try {
    const profile = await ProfileModel.find({ userId: req.userId });
    return res.json({ data: profile });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  const { id: _id } = req.params;
  const profile = { ...req.body };
  delete profile.userId;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).json({ message: 'No profile with that id' });
  }

  try {
    const existing = await ProfileModel.findById(_id);
    if (!existing) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    if (!existing.userId?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const updatedProfile = await ProfileModel.findByIdAndUpdate(
      _id,
      { ...profile, _id },
      { returnDocument: 'after' }
    );

    return res.json(updatedProfile);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteProfile = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ message: `No profile with id: ${id}` });
  }

  try {
    const existing = await ProfileModel.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    if (!existing.userId?.includes(req.userId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await ProfileModel.findByIdAndDelete(id);
    return res.json({ message: 'Profile deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
