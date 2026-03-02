# HOW_TO_USE

This repo has a **backend (Express)** and a **frontend (React / CRA)**.

## Prerequisites
- **Node.js 18.x** (recommended)
- npm

If you use `nvm-windows`, verify:
```bash
node -v
npm -v
```

---

## Project structure (expected)
```
challenge/
  backend/
    src/
      index.js
      routes/
        items.js
        stats.js
  frontend/
    src/
      ...
  data/
    items.json
```

> The backend reads `data/items.json`. If you move folders around, update the data path in the backend routes accordingly.

---

## 1) Start the backend (port 3001)
From the **backend** folder:

```bash
npm install
npm start
```

(or whatever your backend uses, e.g. `node src/index.js` / `npm run dev`)

### Quick API checks
Open these in your browser (or use curl):

- Items list:
  - `http://localhost:3001/api/items?page=1&limit=20`
- Single item:
  - `http://localhost:3001/api/items/1`
- Stats:
  - `http://localhost:3001/api/stats`

Expected list response shape:
```json
{
  "items": [ { "id": 1, "name": "...", "category": "...", "price": 123 } ],
  "total": 5,
  "page": 1,
  "limit": 20
}
```

---

## 2) Start the frontend (port 3000)
From the **frontend** folder:

```bash
npm install
npm start
```

The app should open at:
- `http://localhost:3000`

### Proxy (important)
The frontend uses CRA’s proxy to forward `/api/*` calls to the backend.

In `frontend/package.json`:
```json
"proxy": "http://localhost:3001"
```

> If you change `proxy`, you **must restart** the frontend dev server.

---

## Usage
- Go to **Items**
- Type in the search box to filter
- Click an item to open **/items/:id** detail page

---

## Troubleshooting

### A) “Unexpected token '<' ... is not valid JSON”
This means the frontend tried to parse **HTML** as JSON (usually `index.html`), which happens when `/api/...` is not reaching the backend.

Fix:
1. Ensure backend is running on `http://localhost:3001`
2. Ensure `frontend/package.json` has:
   ```json
   "proxy": "http://localhost:3001"
   ```
3. Restart the frontend (`Ctrl+C`, `npm start`)
4. Hard refresh browser (`Ctrl+Shift+R`)

### B) 304 Not Modified breaks API JSON parsing
If you see 304 responses for `/api/items` or `/api/items/:id`, disable caching for fetches.

Frontend:
```js
fetch(url, { cache: "no-store" })
```

Backend (Express):
```js
res.set("Cache-Control", "no-store");
```

### C) Backend ENOENT file not found (items.json)
If you see:
`ENOENT: no such file or directory ... data/items.json`

Then the backend is pointing at the wrong file path.
- Ensure `challenge/data/items.json` exists
- Update the route `DATA_PATH` to the correct relative path (commonly `../../../data/items.json` from `backend/src/routes`)

### D) No items found
1. Confirm the API returns items:
   - `http://localhost:3001/api/items?page=1&limit=20`
2. Confirm the frontend request `/api/items?...` returns the same JSON (DevTools → Network → Response)
3. Make sure the response has `items: [...]` (array)

---

## Notes
- In dev mode, React `StrictMode` can run effects twice. This is normal.
- If you make changes to the backend routes, restart the backend server.

---

## Environment configuration (.env)
The backend port is configured using a `.env` file.

Example:
```
# Server settings
PORT=3001
```

Make sure this file exists in the **backend root folder** (same level as `package.json`).

The backend will start on:
```
http://localhost:3001
```

The frontend proxy in `frontend/package.json` must match this port:
```json
"proxy": "http://localhost:3001"
```
