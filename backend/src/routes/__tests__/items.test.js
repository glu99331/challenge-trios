const request = require('supertest');
const express = require('express');

// mock fs used by the router
jest.mock('fs', () => ({
  readFile: jest.fn(),
  writeFile: jest.fn(),
}));

const fs = require('fs');
const itemsRouter = require('../items');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/items', itemsRouter);

  // basic error handler so supertest sees status codes
  app.use((err, req, res, next) => {
    res.status(err.status || 500).json({ message: err.message });
  });

  return app;
}

describe('items routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/items returns paginated response shape', async () => {
    fs.readFile.mockImplementation((p, enc, cb) =>
      cb(null, JSON.stringify([{ id: 1, name: 'Apple', price: 1 }]))
    );

    const app = makeApp();
    const res = await request(app).get('/api/items');

    expect(res.status).toBe(200);
    // Updated shape: { items, total, page, limit }
    expect(res.body).toEqual({
      items: [{ id: 1, name: 'Apple', price: 1 }],
      total: 1,
      page: 1,
      limit: 20,
    });
  });

  test('GET /api/items supports q filter + limit', async () => {
    fs.readFile.mockImplementation((p, enc, cb) =>
      cb(
        null,
        JSON.stringify([
          { id: 1, name: 'Apple', price: 1 },
          { id: 2, name: 'Banana', price: 2 },
          { id: 3, name: 'Apricot', price: 3 },
        ])
      )
    );

    const app = makeApp();
    const res = await request(app).get('/api/items?q=ap&limit=1');

    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([{ id: 1, name: 'Apple', price: 1 }]);
    expect(res.body.total).toBe(2);   // Apple + Apricot match "ap"
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(1);
  });

  test('GET /api/items supports page param (pagination)', async () => {
    fs.readFile.mockImplementation((p, enc, cb) =>
      cb(
        null,
        JSON.stringify([
          { id: 1, name: 'A', price: 1 },
          { id: 2, name: 'B', price: 2 },
          { id: 3, name: 'C', price: 3 },
        ])
      )
    );

    const app = makeApp();
    // page=2, limit=2 => should return only item 3
    const res = await request(app).get('/api/items?page=2&limit=2');

    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([{ id: 3, name: 'C', price: 3 }]);
    expect(res.body.total).toBe(3);
    expect(res.body.page).toBe(2);
    expect(res.body.limit).toBe(2);
  });

  test('GET /api/items/:id returns item', async () => {
    fs.readFile.mockImplementation((p, enc, cb) =>
      cb(null, JSON.stringify([{ id: 7, name: 'Desk', price: 50 }]))
    );

    const app = makeApp();
    const res = await request(app).get('/api/items/7');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 7, name: 'Desk', price: 50 });
  });

  test('GET /api/items/:id returns 404 when missing', async () => {
    fs.readFile.mockImplementation((p, enc, cb) =>
      cb(null, JSON.stringify([{ id: 1, name: 'Apple', price: 1 }]))
    );

    const app = makeApp();
    const res = await request(app).get('/api/items/999');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Item not found');
  });

  test('GET /api/items returns 500 if file read fails', async () => {
    fs.readFile.mockImplementation((p, enc, cb) => cb(new Error('disk error')));

    const app = makeApp();
    const res = await request(app).get('/api/items');

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('disk error');
  });

  test('GET /api/items returns 500 if JSON is invalid', async () => {
    fs.readFile.mockImplementation((p, enc, cb) => cb(null, 'not-json'));

    const app = makeApp();
    const res = await request(app).get('/api/items');

    expect(res.status).toBe(500);
    expect(res.body.message).toBeTruthy();
  });

  test('POST /api/items creates item and writes file', async () => {
    // existing items in file
    fs.readFile.mockImplementation((p, enc, cb) =>
      cb(null, JSON.stringify([{ id: 1, name: 'Apple', price: 1 }]))
    );

    fs.writeFile.mockImplementation((p, data, cb) => cb(null));

    jest.spyOn(Date, 'now').mockReturnValue(12345);

    const app = makeApp();
    const res = await request(app)
      .post('/api/items')
      .send({ name: 'Chair', price: 20 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 12345, name: 'Chair', price: 20 });

    // make sure it wrote updated array
    expect(fs.writeFile).toHaveBeenCalledTimes(1);
    const writtenJson = fs.writeFile.mock.calls[0][1];
    const written = JSON.parse(writtenJson);
    expect(written).toEqual([
      { id: 1, name: 'Apple', price: 1 },
      { id: 12345, name: 'Chair', price: 20 },
    ]);

    Date.now.mockRestore();
  });

  test('POST /api/items returns 500 if write fails', async () => {
    fs.readFile.mockImplementation((p, enc, cb) => cb(null, JSON.stringify([])));

    fs.writeFile.mockImplementation((p, data, cb) =>
      cb(new Error('write failed'))
    );

    const app = makeApp();
    const res = await request(app)
      .post('/api/items')
      .send({ name: 'Chair', price: 20 });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('write failed');
  });
});