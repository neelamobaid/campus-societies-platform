const express = require('express');
const bcrypt = require('bcrypt');
const { z } = require('zod');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { requireAuth } = require('../middleware/auth');
const { loginLimiter, signupLimiter } = require('../middleware/rateLimits');

const router = express.Router();
// Compared against when an email is unknown, so known and unknown emails take the same time
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(72), // bcrypt ignores anything past 72 bytes
});

  router.post('/register', signupLimiter, async (req, res) => {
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

router.post('/login', loginLimiter, async (req, res) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: 'Enter your email and password' });
  }

  const { email, password } = result.data;
    const user = await User.findOne({ email });
  const passwordMatches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  if (!user || !passwordMatches) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
});
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;