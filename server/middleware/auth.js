const jwt = require('jsonwebtoken');
const User = require('../models/User');


async function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Please log in' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Please log in again' });
  }

  const user = await User.findById(payload.userId).select('-passwordHash');
  if (!user) {
    return res.status(401).json({ message: 'Please log in again' });
  }

  req.user = user;
  next();
}


function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You are not allowed to do this' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };