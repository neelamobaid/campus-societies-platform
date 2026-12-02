const mongoose = require('mongoose');

const societySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, required: true, trim: true },
    logoUrl: { type: String, trim: true }, // optional
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // who may manage this society
  },
  { timestamps: true }
);

module.exports = mongoose.model('Society', societySchema);