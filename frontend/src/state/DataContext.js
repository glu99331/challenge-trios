import React, { createContext, useCallback, useContext, useState } from 'react';

const DataContext = createContext();

export function DataProvider({ children }) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20 });

  const fetchItems = useCallback(async (opts = {}) => {
    const q = opts.q || '';
    const page = opts.page || 1;
    const limit = opts.limit || 20;

    const params = new URLSearchParams();
    if (q) params.set('q', q);
    params.set('page', page);
    params.set('limit', limit);

    const res = await fetch('/api/items?' + params.toString(), { signal: opts.signal });

    if (!res.ok) {
      throw new Error('Failed to fetch items');
    }

    const json = await res.json();

    console.log('fetchItems response:', json);

    setItems(json.items || []);
    setMeta({ total: json.total || 0, page: json.page || page, limit: json.limit || limit });
  }, []);

  return (
    <DataContext.Provider value={{ items, meta, fetchItems }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);