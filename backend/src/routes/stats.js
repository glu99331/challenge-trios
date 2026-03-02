const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const { computeStats } = require('../utils/stats'); // adjust path if needed

const DATA_PATH = path.join(__dirname, '../../../data/items.json');

let cachedStats = null;

// clear cache if file changes
fs.watch(DATA_PATH, () => {
  cachedStats = null;
});

// GET /api/stats
router.get('/', (req, res, next) => {
  if (cachedStats) {
    return res.json(cachedStats);
  }

  fs.readFile(DATA_PATH, 'utf8', (err, raw) => {
    if (err) return next(err);

    try {
      const items = JSON.parse(raw);
      cachedStats = computeStats(items);
      res.json(cachedStats);
    } catch (e) {
      next(e);
    }
  });
});

module.exports = router;