# Solution

## Backend

### 1. **Refactor blocking I/O**  
- `src/routes/items.js` uses `fs.readFileSync`. Replace with nonâ€‘blocking async operations.
#### Solution: 
Replaced fs.readFileSync and fs.writeFileSync with non-blocking fs.readFile and fs.writeFile so the server can handle multiple requests without blocking, at the cost of slightly more complex callback-based code.

### 2. **Performance**  
- `GET /api/stats` recalculates stats on every request. Cache results, watch file changes, or introduce a smarter strategy.
#### Solution: 
Cached the computed stats in memory and only recompute them when the items.json file changes using fs.watch, reducing repeated CPU work and improving response time at the cost of slightly increased memory usage and added cache invalidation logic.

### 3. Testing
- Add unit tests (Jest) for items routes (happy path + error cases).
#### Solution: 
I added unit tests for the /api/items routes using Jest and Supertest. The tests create a small Express app instance and mock the filesystem so they do not read or modify the real items.json file. The tests cover both happy paths (listing items, searching, fetching by id, creating an item) and error cases (file read errors, invalid JSON, missing items, and write failures).


## Frontend

### 1. **Memory Leak**  
- `Items.js` leaks memory if the component unmounts before fetch completes. Fix it.
#### Solution:
The `Items` component could call `setItems` after unmount if the network request finished late. I fixed this by using an `AbortController` in `useEffect` and aborting the request in the cleanup function. `fetchItems` was updated to accept an optional `{ signal }` and pass it to `fetch`.

This prevents state updates on unmounted components and avoids memory leak warnings. The trade-off is a small change to the data layer to support abort signals.

### 2. **Pagination & Search**  
- Implement paginated list with server-side search (`q` param). Contribute to both client and server.
#### Solution:
Added server-side pagination and search to the `/api/items` endpoint using `q`, `page`, and `limit` query parameters. The backend now filters results by name and returns only the requested page along with metadata (`total`, `page`, `limit`). On the frontend, `DataContext` was updated to pass these parameters and store pagination metadata, and `Items.js` now includes a search input and next/previous buttons to load pages from the server.

This reduces the amount of data sent to the client and improves performance for large datasets, with the trade-off of slightly more state management and API complexity.

### 3. **Performance**  
- The list can grow large. Integrate **virtualization** (e.g., `react-window`) to keep UI smooth.
#### Solution:
To keep the UI responsive as the item list grows, I replaced the normal `<ul>` render with a virtualized list using `react-window` (`FixedSizeList`). This only renders the visible rows instead of mounting every item in the DOM. Trade-off: rows need a fixed height (or you’d use a variable-size list) and the markup is slightly less straightforward than a plain map.

### 4. **UI/UX Polish**  
- Feel free to enhance styling, accessibility, and add loading/skeleton states.
#### Solution:
Improved the Items list UX by adding a real loading state with skeleton rows, an empty-state message, and basic accessibility labels/ARIA (`aria-busy`, `aria-live`, labeled search input). Pagination buttons are disabled while loading to prevent duplicate requests. Trade-off: a small amount of extra UI state (`loading`) and a few more lines of markup/styles.
