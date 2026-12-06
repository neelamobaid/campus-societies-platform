const express = require('express');
const authRouter = require('./routes/auth');
const societiesRouter = require('./routes/societies');
const eventsRouter = require('./routes/events');
const registrationsRouter = require('./routes/registrations');
const feedRouter = require('./routes/feed');
const app = express();
app.use(express.json()); 
app.use('/api/auth', authRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/societies', societiesRouter);

app.use('/api/events', eventsRouter);

app.use('/api/registrations', registrationsRouter);

app.use('/api/feed', feedRouter);

module.exports = app;