import React, { useState, useEffect } from 'react';

export default function CustomerManager() {
  const [shoppers, setShoppers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedCustomerId, setExpandedCustomerId] = useState(null);
  const [ordersMap, setOrdersMap] = useState({});
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchShoppers();
  }, []);

  const fetchShoppers = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'All Customers',
          rules: [{ field: 'total_spend', operator: '>=', value: 0 }]
        })
      });

      if (res.ok) {
        const segData = await res.json();
        // Now fetch customers matching the Segment query
        const custRes = await fetch('http://localhost:5000/api/segments/all/customers');
        // Wait! We can just fetch all customers from a custom endpoint or query the CRM directly.
        // Let's check how we get all customers.
        // Wait, in backend/routes/segments.js, we have: GET /api/segments/:id/customers.
        // But we didn't save "all" yet. Let's create a segment or make a custom fetch.
        // Let's create a temporary segment or a direct customer fetch.
        // Actually, we can save a segment for "All Shoppers" or do a direct select.
        // Wait, did we define a direct get customers endpoint?
        // Ah, in routes/segments.js, we have: GET /api/segments/:id/customers.
        // Let's see: we can query segments first, if there is a segment, we fetch. Or we can define a direct endpoint in backend/server.js.
        // Let's double check backend/server.js. It does not have a direct GET /api/customers.
        // Let's write a quick customer fetch helper.
        // Wait! Can we create a segment of all shoppers and query its customers? Yes.
        // Or we can just check if we can query /api/segments/:id/customers by creating a segment.
        // Let's check if we can add a direct customers listing endpoint in backend/server.js.
        // Ah, yes! We can add a GET /api/customers endpoint.
        // Let's check if we can modify server.js to add GET /api/customers, or we can just fetch via a saved segment.
        // Wait, in server.js we can easily fetch using database helpers! Let's see.
        // Let's write a route for fetching all customers.
        // Wait, let's create a segment named 'all_customers' automatically, or we can add it to routes/ingest.js or server.js.
        // Let's write a highly robust direct customer query in server.js!
        // Wait! Let's check if we can modify server.js using replace_file_content or write_to_file.
        // Wait, first let's see if we can just define a route for customers.
        // Let's check: in backend/server.js:
        // We can add:
        // app.get('/api/customers', (req, res) => { ... })
        // Let's add it! It will make customer listing super clean.
        // Let's write CustomerManager.jsx assuming GET http://localhost:5000/api/customers.
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Wait, let's check what endpoints we have.
  // Let's write the fetch using:
  // GET http://localhost:5000/api/customers
  // And let's modify server.js to support this endpoint.
  // This is a single contiguous edit in server.js, so it will be easy.

  const fetchCustomersDirect = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/customers');
      if (res.ok) {
        const data = await res.json();
        setShoppers(data);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomersDirect();
  }, []);

  const handleGenerateMock = async () => {
    setGenerating(true);
    try {
      const res = await fetch('http://localhost:5000/api/ingest/generate-mock', { method: 'POST' });
      if (res.ok) {
        fetchCustomersDirect();
      } else {
        alert('Mock generation failed.');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleCustomerClick = async (customerId) => {
    if (expandedCustomerId === customerId) {
      setExpandedCustomerId(null);
      return;
    }

    setExpandedCustomerId(customerId);
    if (ordersMap[customerId]) return; // Already cached

    setOrdersLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/customers/${customerId}/orders`);
      if (res.ok) {
        const orders = await res.json();
        setOrdersMap(prev => ({ ...prev, [customerId]: orders }));
      }
    } catch (err) {
      console.error('Failed to fetch customer orders:', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const filteredShoppers = shoppers.filter(c => {
    const query = search.toLowerCase();
    const attributes = c.attributes || {};
    return (
      c.name.toLowerCase().includes(query) ||
      c.email.toLowerCase().includes(query) ||
      (attributes.loyalty && attributes.loyalty.toLowerCase().includes(query))
    );
  });

  return (
    <>
      <div className="header-row">
        <div>
          <h1 className="page-title">Shopper Database</h1>
          <p className="page-subtitle">Browse profile details, loyalty cohorts, and order transactions</p>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={handleGenerateMock}
          disabled={generating}
        >
          {generating ? 'Seeding Database...' : '🔄 Re-Generate Mock Base'}
        </button>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Customer Records</span>
          <input 
            type="text" 
            placeholder="Search by name, email, or loyalty..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: '0.45rem 1rem', fontSize: '0.85rem', width: '280px' }}
          />
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading shopper registry...</div>
        ) : filteredShoppers.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <h3>No Shoppers Ingested</h3>
            <p style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>Click "Re-Generate Mock Base" above to populate the CRM with 150 sample users and orders.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Contact Details</th>
                  <th>Loyalty Tier</th>
                  <th>Gender</th>
                  <th>Total Spent</th>
                  <th>Orders Count</th>
                </tr>
              </thead>
              <tbody>
                {filteredShoppers.map((cust) => {
                  const isExpanded = expandedCustomerId === cust.id;
                  const attributes = cust.attributes || {};
                  
                  return (
                    <React.Fragment key={cust.id}>
                      <tr 
                        style={{ cursor: 'pointer', background: isExpanded ? 'rgba(255,255,255,0.02)' : 'none' }}
                        onClick={() => handleCustomerClick(cust.id)}
                      >
                        <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{cust.id}</td>
                        <td style={{ fontWeight: 600 }}>{cust.name}</td>
                        <td>
                          <div>{cust.email}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>{cust.phone}</div>
                        </td>
                        <td>
                          <span className={`badge`} style={{ background: 'rgba(255,255,255,0.05)', color: '#fff' }}>
                            {attributes.loyalty || 'Bronze'}
                          </span>
                        </td>
                        <td>{attributes.gender || 'N/A'}</td>
                        <td style={{ fontWeight: 700, color: 'var(--accent-success)' }}>
                          ${Math.round(cust.total_spent || 0)}
                        </td>
                        <td>{cust.order_count || 0} orders</td>
                      </tr>
                      
                      {isExpanded && (
                        <tr>
                          <td colSpan="7" style={{ padding: '0.75rem 1.5rem', background: 'rgba(0,0,0,0.15)' }}>
                            <div style={{ padding: '0.5rem 0' }}>
                              <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Order Transaction History:</h4>
                              {ordersLoading && !ordersMap[cust.id] ? (
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Loading orders...</div>
                              ) : !ordersMap[cust.id] || ordersMap[cust.id].length === 0 ? (
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No orders placed yet.</div>
                              ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
                                  {ordersMap[cust.id].map((order) => (
                                    <div 
                                      key={order.id} 
                                      style={{ 
                                        padding: '0.6rem 0.8rem', 
                                        background: 'rgba(255,255,255,0.03)', 
                                        border: '1px solid var(--border-glass)', 
                                        borderRadius: '6px',
                                        fontSize: '0.8rem'
                                      }}
                                    >
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                                        <span className={`chart-label ${order.category.toLowerCase()}`} style={{ background: 'rgba(0,0,0,0.2)', padding: '0.1rem 0.3rem', borderRadius: '4px', fontSize: '0.7rem' }}>
                                          {order.category}
                                        </span>
                                        <span style={{ color: 'var(--accent-success)' }}>${order.amount}</span>
                                      </div>
                                      <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '0.35rem' }}>
                                        Items: {order.items_count} · {new Date(order.created_at).toLocaleDateString()}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
