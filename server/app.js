const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const authRouter = require('./routes/auth');
const societiesRouter = require('./routes/societies');
const eventsRouter = require('./routes/events');
const registrationsRouter = require('./routes/registrations');
const feedRouter = require('./routes/feed');

const app = express();

// Behind a hosting provider's proxy, trust it so we see each visitor's real address
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/societies', societiesRouter);
app.use('/api/events', eventsRouter);
app.use('/api/registrations', registrationsRouter);
app.use('/api/feed', feedRouter);

// Unknown address
app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// Any error: log it for us, tell the visitor only the basics
app.use((error, req, res, next) => {
  console.error(error);
  if (error.status && error.status < 500) {
    return res.status(error.status).json({ message: 'Bad request' });
  }
  res.status(500).json({ message: 'Something went wrong' });
});

module.exports = app;