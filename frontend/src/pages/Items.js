import React, { useEffect, useMemo, useState } from 'react';
import { useData } from '../state/DataContext';
import { Link } from 'react-router-dom';
import { FixedSizeList as List } from 'react-window';

function Items() {
  const { items, meta, fetchItems } = useData();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const limit = 20;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetchItems({ q, page, limit, signal: controller.signal })
      .catch(err => {
        if (err.name !== 'AbortError') console.error(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [fetchItems, q, page]);

  const totalPages = Math.max(1, Math.ceil((meta.total || 0) / limit));

  const Row = ({ index, style }) => {
    const item = items[index];
    if (!item) return null;

    return (
      <div style={{ ...style, display: 'flex', alignItems: 'center', padding: '0 8px' }}>
        <Link to={'/items/' + item.id}>{item.name}</Link>
      </div>
    );
  };

  const SkeletonRow = ({ index, style }) => (
    <div
      style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        padding: '0 8px'
      }}
      aria-hidden="true"
    >
      <div
        style={{
          height: 12,
          width: `${60 + (index % 4) * 10}%`,
          background: '#eee',
          borderRadius: 6
        }}
      />
    </div>
  );

  const listHeight = useMemo(() => 400, []);

  return (
    <div style={{ padding: 16, maxWidth: 720, margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 12px 0', fontSize: 20 }}>Items</h1>

      <div style={{ marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <label htmlFor="item-search" style={{ fontSize: 14 }}>
          Search
        </label>
        <input
          id="item-search"
          value={q}
          onChange={e => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Type a name..."
          style={{ padding: 8, width: 260 }}
          aria-label="Search items by name"
        />
      </div>

      {loading ? (
        <div aria-busy="true" aria-live="polite">
          <p style={{ marginTop: 0 }}>Loading items…</p>
          <List height={listHeight} itemCount={limit} itemSize={36} width="100%">
            {SkeletonRow}
          </List>
        </div>
      ) : items.length === 0 ? (
        <p role="status" style={{ marginTop: 0 }}>
          No items found.
        </p>
      ) : (
        <List height={listHeight} itemCount={items.length} itemSize={36} width="100%">
          {Row}
        </List>
      )}

      <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <button
          disabled={page <= 1 || loading}
          onClick={() => setPage(p => p - 1)}
          aria-label="Previous page"
        >
          Prev
        </button>

        <span aria-live="polite" style={{ fontSize: 14 }}>
          Page {page} / {totalPages} ({meta.total || 0} total)
        </span>

        <button
          disabled={page >= totalPages || loading}
          onClick={() => setPage(p => p + 1)}
          aria-label="Next page"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default Items;