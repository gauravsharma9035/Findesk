import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

import User from '../models/userModel.js';
import ProfileModel from '../models/ProfileModel.js';
import sendEmail from '../utils/sendEmail.js';

const SECRET = process.env.SECRET;

const sanitizeUser = (userDoc) => {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.resetToken;
  delete obj.expireToken;
  return obj;
};

const hashResetToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const signin = async (req, res) => {
  const { email, password } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (!existingUser) {
      return res.status(404).json({ message: "User doesn't exist" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, existingUser.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const userProfile = await ProfileModel.findOne({ userId: existingUser._id.toString() });
    const token = jwt.sign({ email: existingUser.email, id: existingUser._id }, SECRET, {
      expiresIn: '1h',
    });

    return res.status(200).json({
      result: sanitizeUser(existingUser),
      userProfile,
      token,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Something went wrong' });
  }
};

export const signup = async (req, res) => {
  const { email, password, confirmPassword, firstName, lastName } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exist' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Password don't match" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await User.create({
      email,
      password: hashedPassword,
      name: `${firstName || ''} ${lastName || ''}`.trim(),
    });

    const token = jwt.sign({ email: result.email, id: result._id }, SECRET, {
      expiresIn: '1h',
    });

    return res.status(200).json({
      result: sanitizeUser(result),
      userProfile: null,
      token,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Something went wrong' });
  }
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ error: 'Valid email is required' });
  }

  try {
    const user = await User.findOne({ email: email.trim() });
    if (!user) {
      return res.status(422).json({ error: 'User does not exist in our database' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetToken = hashResetToken(rawToken);
    user.expireToken = Date.now() + 3600000;
    await user.save();

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset/${rawToken}`;
    await sendEmail({
      toEmail: user.email,
      toName: user.name || user.email,
      subject: 'Password reset request',
      htmlContent: `
        <p>You requested for password reset from FinDesk application</p>
        <h5>Please click this <a href="${resetUrl}">link</a> to reset your password</h5>
        <p>Link not clickable?, copy and paste the following url in your address bar.</p>
        <p>${resetUrl}</p>
        <p>If this was a mistake, just ignore this email and nothing will happen.</p>
      `,
    });

    return res.json({ message: 'check your email' });
  } catch (error) {
    console.error('forgotPassword error:', error);
    return res.status(500).json({ error: 'Failed to send password reset email' });
  }
};

export const resetPassword = async (req, res) => {
  const newPassword = req.body?.password;
  const sentToken = req.body?.token;

  if (typeof sentToken !== 'string' || !/^[a-f0-9]{64}$/i.test(sentToken)) {
    return res.status(400).json({ error: 'Invalid reset token' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const hashedToken = hashResetToken(sentToken);
    const user = await User.findOne({
      resetToken: hashedToken,
      expireToken: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(422).json({ error: 'Try again session expired' });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.resetToken = undefined;
    user.expireToken = undefined;
    await user.save();

    return res.json({ message: 'password updated success' });
  } catch (error) {
    console.error('resetPassword error:', error);
    return res.status(500).json({ error: 'Failed to reset password' });
  }
};
