import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';

function ItemDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [err, setErr] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    setItem(null);
    setErr(null);

    fetch('/api/items/' + id)
      .then(res => (res.ok ? res.json() : Promise.reject(res)))
      .then(setItem)
      .catch(() => setErr('Could not load item.'));
  }, [id]);

  if (err) {
    return (
      <div style={{ padding: 16 }}>
        <p style={{ marginTop: 0 }}>{err}</p>
        <button onClick={() => navigate('/')}>Back</button>
      </div>
    );
  }

  if (!item) return <p style={{ padding: 16 }}>Loading…</p>;

  return (
    <div style={{ padding: 16, maxWidth: 720, margin: '0 auto' }}>
      <Link to="/" style={{ display: 'inline-block', marginBottom: 12 }}>
        ← Back
      </Link>
      <h2 style={{ marginTop: 0 }}>{item.name}</h2>
      <p><strong>Category:</strong> {item.category}</p>
      <p><strong>Price:</strong> ${item.price}</p>
    </div>
  );
}

export default ItemDetail;