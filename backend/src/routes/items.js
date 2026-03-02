const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');
// Utility to read data (intentionally sync to highlight blocking issue)
function readData(cb) {
  fs.readFile(DATA_PATH, 'utf8', (err, raw) => {
    if (err) return cb(err);
    try {
      cb(null, JSON.parse(raw));
    } catch (e) {
      cb(e);
    }
  });
}

// GET /api/items
router.get('/', (req, res, next) => {
  readData((err, data) => {
    if (err) return next(err);

    const { limit, q, page } = req.query;
    let results = data;

    if (q) {
      // Simple substring search (sub-optimal)
      results = results.filter(item =>
        item.name.toLowerCase().includes(q.toLowerCase())
      );
    }

    const pageSize = limit ? parseInt(limit, 10) : 20;
    const pageNum = page ? parseInt(page, 10) : 1;

    const total = results.length;
    const start = (pageNum - 1) * pageSize;
    const paged = results.slice(start, start + pageSize);

    res.json({
      items: paged,
      total,
      page: pageNum,
      limit: pageSize
    });
  });
});

// GET /api/items/:id
router.get('/:id', (req, res, next) => {
  readData((err, data) => {
    if (err) return next(err);

    const item = data.find(i => i.id === parseInt(req.params.id));
    if (!item) {
      const err = new Error('Item not found');
      err.status = 404;
      return next(err);
    }

    res.json(item);
  });
});

// POST /api/items
router.post('/', (req, res, next) => {
  // TODO: Validate payload (intentional omission)
  const item = req.body;

  readData((err, data) => {
    if (err) return next(err);

    item.id = Date.now();
    data.push(item);

    fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), writeErr => {
      if (writeErr) return next(writeErr);
      res.status(201).json(item);
    });
  });
});

module.exports = router;