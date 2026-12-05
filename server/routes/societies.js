const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Society = require('../models/Society');
const { requireAuth, requireRole } = require('../middleware/auth');
const User = require('../models/User');
const Follow = require('../models/Follow');

const router = express.Router();

const societySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(1000),
  logoUrl: z.url().optional(),
});

// Only the super admin can create a society
router.post('/', requireAuth, requireRole('superAdmin'), async (req, res) => {
  const result = societySchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: 'Enter a name, a description of at least 10 characters, and optionally a valid logo link' });
  }

  try {
    const society = await Society.create(result.data);
    res.status(201).json(society);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A society with that name already exists' });
    }
    throw error;
  }
});

// Anyone can see the list of societies
router.get('/', async (req, res) => {
  const societies = await Society.find().select('-admins').sort('name');
  res.json(societies);
});

// Anyone can see one society
router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Society not found' });
  }
  const society = await Society.findById(req.params.id).select('-admins');
  if (!society) {
    return res.status(404).json({ message: 'Society not found' });
  }
  res.json(society);
});
const assignAdminSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
});

// Only the super admin can make someone a society admin
router.post('/:id/admins', requireAuth, requireRole('superAdmin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Society not found' });
  }

  const result = assignAdminSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: 'Enter a valid email' });
  }

  const user = await User.findOne({ email: result.data.email });
  if (!user) {
    return res.status(404).json({ message: 'No user with that email. They need to sign up first' });
  }

  // $addToSet adds the person only if they are not already in the list
  const society = await Society.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { admins: user._id } },
    { new: true }
  ).populate('admins', 'name email');

  if (!society) {
    return res.status(404).json({ message: 'Society not found' });
  }

  if (user.role === 'student') {
    user.role = 'societyAdmin';
    await user.save();
  }

  res.json(society);
});

// Follow a society (any logged-in user)
router.post('/:id/follow', requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Society not found' });
  }
  if (!(await Society.exists({ _id: req.params.id }))) {
    return res.status(404).json({ message: 'Society not found' });
  }

  try {
    await Follow.create({ user: req.user._id, society: req.params.id });
  } catch (error) {
    if (error.code !== 11000) throw error; // already following is fine
  }
  res.json({ following: true });
});

// Unfollow a society
router.delete('/:id/follow', requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Society not found' });
  }
  await Follow.deleteOne({ user: req.user._id, society: req.params.id });
  res.json({ following: false });
});

// The societies I follow
router.get('/following/mine', requireAuth, async (req, res) => {
  const follows = await Follow.find({ user: req.user._id }).populate('society', 'name description');
  res.json(follows.map((follow) => follow.society).filter(Boolean));
});

module.exports = router;