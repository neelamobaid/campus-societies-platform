const express = require('express');
const bcrypt = require('bcrypt');
const { z } = require('zod');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(72), // bcrypt ignores anything past 72 bytes
});

router.post('/register', async (req, res) => {
  const result = registerSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: 'Enter a name, a valid email and a password of 8 to 72 characters' });
  }

  const { name, email, password } = result.data;
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'That email is already registered' });
    }
    throw error;
  }
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string().min(1).max(72),
});

router.post('/login', async (req, res) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: 'Enter your email and password' });
  }

  const { email, password } = result.data;
  const user = await User.findOne({ email });
  const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));

  if (!passwordMatches) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
});
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});
// Temporary: only here to test requireRole. We will delete it later.
router.get('/admin-check', requireAuth, requireRole('superAdmin'), (req, res) => {
  res.json({ message: `Welcome, ${req.user.name}. You are a super admin.` });
});
module.exports = router;