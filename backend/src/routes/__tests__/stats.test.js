const request = require('supertest');
const express = require('express');

let watchCallback = null;

// Mock fs ONCE at the top-level
jest.mock('fs', () => ({
  readFile: jest.fn(),
  watch: jest.fn((path, cb) => {
    watchCallback = cb;              // capture invalidation callback
    return { close: jest.fn() };     // mimic FSWatcher
  }),
}));

// Helper: set fs.readFile mock to support (path, cb) and (path, enc, cb)
function mockReadFileSuccess(fs, jsonValue) {
  fs.readFile.mockImplementation((...args) => {
    const cb = args[args.length - 1];
    cb(null, JSON.stringify(jsonValue));
  });
}

function mockReadFileError(fs, message) {
  fs.readFile.mockImplementation((...args) => {
    const cb = args[args.length - 1];
    cb(new Error(message));
  });
}

function mockReadFileRaw(fs, raw) {
  fs.readFile.mockImplementation((...args) => {
    const cb = args[args.length - 1];
    cb(null, raw);
  });
}

// IMPORTANT: require statsRouter AFTER resetModules so cachedStats resets
function makeApp() {
  const statsRouter = require('../stats');

  const app = express();
  app.use('/api/stats', statsRouter);

  // error handler so we can assert { message }
  app.use((err, req, res, next) => {
    res.status(err.status || 500).json({ message: err.message });
  });

  return app;
}

describe('stats routes', () => {
  let fs;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();     // ✅ resets module state (cachedStats) between tests
    watchCallback = null;

    fs = require('fs');      // re-require after resetModules
  });

  test('GET /api/stats returns total + averagePrice', async () => {
    mockReadFileSuccess(fs, [{ price: 10 }, { price: 30 }]);

    const app = makeApp();
    const res = await request(app).get('/api/stats');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total: 2, averagePrice: 20 });
    expect(fs.readFile).toHaveBeenCalledTimes(1);
  });

  test('GET /api/stats caches result (2nd request does not re-read file)', async () => {
    mockReadFileSuccess(fs, [{ price: 10 }, { price: 30 }]);

    const app = makeApp();

    const res1 = await request(app).get('/api/stats');
    expect(res1.status).toBe(200);
    expect(fs.readFile).toHaveBeenCalledTimes(1);

    const res2 = await request(app).get('/api/stats');
    expect(res2.status).toBe(200);
    expect(fs.readFile).toHaveBeenCalledTimes(1); // ✅ still 1 due to cache
  });

  test('fs.watch invalidates cache; next request recomputes', async () => {
    // first request -> avg 20
    fs.readFile.mockImplementationOnce((...args) => {
      const cb = args[args.length - 1];
      cb(null, JSON.stringify([{ price: 10 }, { price: 30 }]));
    });

    // after invalidation -> avg 100
    fs.readFile.mockImplementationOnce((...args) => {
      const cb = args[args.length - 1];
      cb(null, JSON.stringify([{ price: 100 }]));
    });

    const app = makeApp();

    const res1 = await request(app).get('/api/stats');
    expect(res1.status).toBe(200);
    expect(res1.body).toEqual({ total: 2, averagePrice: 20 });

    expect(typeof watchCallback).toBe('function');
    watchCallback(); // simulate file change

    const res2 = await request(app).get('/api/stats');
    expect(res2.status).toBe(200);
    expect(res2.body).toEqual({ total: 1, averagePrice: 100 });

    expect(fs.readFile).toHaveBeenCalledTimes(2);
  });

  test('GET /api/stats returns 500 if file read fails', async () => {
    mockReadFileError(fs, 'disk error');

    const app = makeApp();
    const res = await request(app).get('/api/stats');

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('disk error');
  });

  test('GET /api/stats returns 500 if JSON is invalid', async () => {
    mockReadFileRaw(fs, 'not-json');

    const app = makeApp();
    const res = await request(app).get('/api/stats');

    expect(res.status).toBe(500);
    expect(res.body.message).toBeTruthy();
  });
});