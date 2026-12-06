const { rateLimit } = require('express-rate-limit');

const common = { standardHeaders: 'draft-7', legacyHeaders: false };

// Slows down password guessing (counted per connection)
const loginLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { message: 'Too many login attempts. Try again in 15 minutes.' },
});

// Slows down mass account creation
const signupLimiter = rateLimit({
  ...common,
  windowMs: 60 * 60 * 1000,
  limit: 30,
  message: { message: 'Too many sign-ups from this connection. Try again later.' },
});

const actionLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.user._id),
  message: { message: 'Too many attempts. Please wait a minute.' },
});

module.exports = { loginLimiter, signupLimiter, actionLimiter };