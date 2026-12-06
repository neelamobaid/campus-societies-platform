const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    society: { type: mongoose.Schema.Types.ObjectId, ref: 'Society', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    venue: { type: String, required: true, trim: true },
    seatLimit: { type: Number, required: true, min: 1 },
    confirmedCount: { type: Number, default: 0, min: 0 },
    registrationDeadline: { type: Date, required: true },
    status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);