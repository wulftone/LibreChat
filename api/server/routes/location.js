const express = require('express');
const { updateUserLocation } = require('~/models');
const { requireJwtAuth } = require('~/server/middleware');

const router = express.Router();
router.use(requireJwtAuth);

/**
 * PATCH /api/location
 * Updates the user's stored location string.
 */
router.patch('/', async (req, res) => {
  const { location } = req.body;
  if (typeof location !== 'string') {
    return res.status(400).json({ error: 'Location must be a string.' });
  }

  try {
    const updatedUser = await updateUserLocation(req.user.id, location.trim());
    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ success: true, location: updatedUser.personalization?.location ?? '' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
