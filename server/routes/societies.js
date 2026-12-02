const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Society = require('../models/Society');
const { requireAuth, requireRole } = require('../middleware/auth');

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

module.exports = router;