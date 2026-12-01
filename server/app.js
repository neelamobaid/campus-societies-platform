const express = require('express');
const authRouter = require('./routes/auth');
const app = express();
app.use(express.json()); 
app.use('/api/auth', authRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

module.exports = app;