import React, { useState, useEffect } from 'react';

export default function Dashboard({ activeTab, onNavigate }) {
  const [stats, setStats] = useState({ customers: 0, orders: 0, revenue: 0, categories: [] });
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCampaignId, setActiveCampaignId] = useState(null);
  const [campaignDetails, setCampaignDetails] = useState(null);
  const [aiInsights, setAiInsights] = useState({});
  const [insightsLoading, setInsightsLoading] = useState(false);

  useEffect(() => {
    fetchStats();
    fetchCampaigns();

    // Setup EventSource for real-time campaign callback updates!
    const eventSource = new EventSource('http://localhost:5000/api/stream');

    eventSource.addEventListener('receipt', (e) => {
      const data = JSON.parse(e.data);
      // Update campaigns state in place to show real-time stats count updates!
      setCampaigns((prevCampaigns) =>
        prevCampaigns.map((camp) => {
          if (camp.id === data.campaign_id) {
            const updated = { ...camp };
            updated.total_sent = (updated.total_sent || 0);
            
            // Adjust stats counts dynamically based on incoming status
            if (data.status === 'delivered') updated.total_delivered = (updated.total_delivered || 0) + 1;
            if (data.status === 'failed') updated.total_failed = (updated.total_failed || 0) + 1;
            if (data.status === 'opened') updated.total_opened = (updated.total_opened || 0) + 1;
            if (data.status === 'read') {
              updated.total_read = (updated.total_read || 0) + 1;
              updated.total_opened = (updated.total_opened || 0) + 1; // Read implies opened
            }
            if (data.status === 'clicked') {
              updated.total_clicked = (updated.total_clicked || 0) + 1;
              updated.total_read = (updated.total_read || 0) + 1;
              updated.total_opened = (updated.total_opened || 0) + 1;
            }
            if (data.status === 'converted') {
              updated.total_converted = (updated.total_converted || 0) + 1;
              updated.total_clicked = (updated.total_clicked || 0) + 1;
              updated.total_read = (updated.total_read || 0) + 1;
              updated.total_opened = (updated.total_opened || 0) + 1;
              // Trigger a stats refresh to show the new conversion order
              fetchStats();
            }
            return updated;
          }
          return camp;
        })
      );

      // If we are currently viewing this campaign's detail panel, refresh details
      if (activeCampaignId && activeCampaignId === data.campaign_id) {
        fetchCampaignDetails(data.campaign_id);
      }
    });

    eventSource.addEventListener('campaign_status', (e) => {
      const data = JSON.parse(e.data);
      setCampaigns((prevCampaigns) =>
        prevCampaigns.map((camp) => {
          if (camp.id === data.campaignId) {
            return { ...camp, status: data.status };
          }
          return camp;
        })
      );
      fetchCampaigns();
    });

    return () => {
      eventSource.close();
    };
  }, [activeCampaignId]);

  const fetchStats = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/campaigns');
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data);
      }
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch campaigns:', err);
      setLoading(false);
    }
  };

  const fetchCampaignDetails = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/campaigns/${id}`);
      if (res.ok) {
        const data = await res.json();
        setCampaignDetails(data);
      }
    } catch (err) {
      console.error('Failed to fetch campaign details:', err);
    }
  };

  const handleCampaignClick = (id) => {
    if (activeCampaignId === id) {
      setActiveCampaignId(null);
      setCampaignDetails(null);
    } else {
      setActiveCampaignId(id);
      setCampaignDetails(null); // Clear previous
      fetchCampaignDetails(id);
    }
  };

  const handleSendCampaign = async (id, e) => {
    e.stopPropagation(); // Avoid expanding details
    try {
      const res = await fetch(`http://localhost:5000/api/campaigns/${id}/send`, { method: 'POST' });
      if (res.ok) {
        // Optimistic status update
        setCampaigns(prev => prev.map(c => c.id === id ? { ...c, status: 'sending' } : c));
        fetchCampaigns();
      } else {
        const err = await res.json();
        alert('Error: ' + err.error);
      }
    } catch (err) {
      alert('Send failed: ' + err.message);
    }
  };

  const generateInsights = async (id, e) => {
    e.stopPropagation();
    setInsightsLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/campaigns/${id}/insights`);
      if (res.ok) {
        const data = await res.json();
        setAiInsights(prev => ({ ...prev, [id]: data.insights }));
      }
    } catch (err) {
      console.error('Failed to generate insights:', err);
    } finally {
      setInsightsLoading(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading analytics dashboard...</div>;
  }

  return (
    <>
      <div className="header-row">
        <div>
          <h1 className="page-title">Growth Dashboard</h1>
          <p className="page-subtitle">Real-time performance tracker of shopper outreach campaigns</p>
        </div>
        {stats.customers === 0 && (
          <button className="btn btn-primary" onClick={() => onNavigate('shoppers')}>
            Generate Mock Shoppers
          </button>
        )}
      </div>

      {/* Metrics Grid */}
      <div className="metrics-grid">
        <div className="card metric-card">
          <span className="metric-label">Total Shoppers</span>
          <span className="metric-value">{stats.customers.toLocaleString()}</span>
          <span className="metric-change up">★ Active Database</span>
        </div>
        <div className="card metric-card blue">
          <span className="metric-label">Orders Generated</span>
          <span className="metric-value">{stats.orders.toLocaleString()}</span>
          <span className="metric-change up">
            +{(stats.orders / (stats.customers || 1)).toFixed(1)} orders / customer
          </span>
        </div>
        <div className="card metric-card green">
          <span className="metric-label">Gross Revenue</span>
          <span className="metric-value">${Math.round(stats.revenue).toLocaleString()}</span>
          <span className="metric-change up">
            Avg Order: ${stats.orders > 0 ? Math.round(stats.revenue / stats.orders) : 0}
          </span>
        </div>
      </div>

      {/* Category Breakdown & Campaigns Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Campaign List Card */}
        <div className="card">
          <div className="card-title">
            <span>Outreach Campaigns</span>
            <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => onNavigate('campaigns')}>
              + New Campaign
            </button>
          </div>
          
          {campaigns.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              No campaigns created yet. Click "+ New Campaign" to launch your first shopper outreach!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {campaigns.map((camp) => {
                const isExpanded = activeCampaignId === camp.id;
                const progressWidth = camp.total_sent > 0 
                  ? `${((camp.total_delivered / camp.total_sent) * 100).toFixed(0)}%` 
                  : '0%';
                
                return (
                  <div 
                    key={camp.id} 
                    className={`card`} 
                    style={{ 
                      background: 'rgba(255, 255, 255, 0.02)', 
                      cursor: 'pointer',
                      borderLeft: isExpanded ? '3px solid var(--accent-primary)' : '1px solid var(--border-glass)',
                      padding: '1.25rem'
                    }}
                    onClick={() => handleCampaignClick(camp.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                          <span style={{ fontWeight: 600, fontSize: '1.05rem' }}>{camp.name}</span>
                          <span className={`badge badge-${camp.channel}`}>{camp.channel.toUpperCase()}</span>
                        </div>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                          Segment: <strong>{camp.segment_name}</strong>
                        </p>
                      </div>

                      {/* Action status button */}
                      <div>
                        {camp.status === 'draft' ? (
                          <button className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={(e) => handleSendCampaign(camp.id, e)}>
                            🚀 Send Campaign
                          </button>
                        ) : camp.status === 'sending' ? (
                          <span className="badge badge-sent pulse-active">SENDING...</span>
                        ) : (
                          <span className="badge badge-read">SENT</span>
                        )}
                      </div>
                    </div>

                    {camp.status !== 'draft' && (
                      <div style={{ marginTop: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                          <span>Dispatching Status</span>
                          <span>{camp.total_delivered} / {camp.total_sent} Delivered</span>
                        </div>
                        <div className="progress-container">
                          <div className="progress-bar" style={{ width: progressWidth }}></div>
                        </div>

                        {/* Live Conversion Rate Indicator */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.5rem', marginTop: '0.85rem', textAlign: 'center', background: 'rgba(0,0,0,0.15)', padding: '0.5rem', borderRadius: '8px' }}>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Delivered</div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-secondary)' }}>{camp.total_delivered}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Read</div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-success)' }}>{camp.total_read}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Clicked</div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-warning)' }}>{camp.total_clicked}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Orders</div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#34d399' }}>{camp.total_converted}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Failed</div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-danger)' }}>{camp.total_failed}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Drill-down campaign logs & AI Insights */}
                    {isExpanded && (
                      <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-glass)', paddingTop: '1rem' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                            onClick={(e) => generateInsights(camp.id, e)}
                            disabled={camp.status === 'draft' || insightsLoading}
                          >
                            🧠 AI Campaign Performance Analysis
                          </button>
                        </div>

                        {aiInsights[camp.id] && (
                          <div className="insights-box animate-pulse-glow" dangerouslySetInnerHTML={{ __html: aiInsights[camp.id] }} />
                        )}

                        {campaignDetails ? (
                          <div style={{ marginTop: '1rem' }}>
                            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Message Sent:</h4>
                            <div style={{ padding: '0.75rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', fontSize: '0.85rem', whiteSpace: 'pre-wrap', marginBottom: '1rem', border: '1px solid var(--border-glass)' }}>
                              {campaignDetails.campaign.message_template}
                            </div>

                            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Delivery Event Log (Last 100):</h4>
                            {campaignDetails.logs.length === 0 ? (
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No logs available yet.</div>
                            ) : (
                              <div className="table-container" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                <table style={{ fontSize: '0.8rem' }}>
                                  <thead>
                                    <tr>
                                      <th>Shopper</th>
                                      <th>Recipient Address</th>
                                      <th>Status</th>
                                      <th>Last Event Time</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {campaignDetails.logs.map((log) => (
                                      <tr key={log.id}>
                                        <td>{log.customer_name}</td>
                                        <td>{log.recipient}</td>
                                        <td>
                                          <span className={`badge badge-${log.status}`}>
                                            {log.status.toUpperCase()}
                                          </span>
                                          {log.error_reason && (
                                            <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--accent-danger)' }}>
                                              {log.error_reason}
                                            </span>
                                          )}
                                        </td>
                                        <td>{new Date(log.updated_at).toLocaleTimeString()}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Loading logs...</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar categories widget */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card">
            <div className="card-title" style={{ fontSize: '1rem' }}>Category Sales</div>
            <div className="custom-bar-chart">
              {stats.categories.length === 0 ? (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>No sales data.</div>
              ) : (
                stats.categories.map(cat => {
                  const maxSales = Math.max(...stats.categories.map(c => c.sales), 1);
                  const pct = `${((cat.sales / maxSales) * 100).toFixed(0)}%`;
                  return (
                    <div key={cat.category} className="chart-bar-row">
                      <span className="chart-label">{cat.category}</span>
                      <div className="chart-bar-bg">
                        <div className={`chart-bar-fill ${cat.category.toLowerCase()}`} style={{ width: pct }}></div>
                      </div>
                      <span className="chart-value">${Math.round(cat.sales)}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="card" style={{ background: 'linear-gradient(to bottom right, rgba(99, 102, 241, 0.1), rgba(14, 165, 233, 0.05))', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
            <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              ⚡ AI Recommendation
            </h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
              Your Coffee lovers have the highest open-to-click conversion rate (42%). 
              Try drafting a <strong>WhatsApp campaign</strong> with a discount coupon targeting Coffee enthusiasts who haven't ordered in the past 30 days.
            </p>
            <button className="btn btn-primary" style={{ width: '100%', padding: '0.45rem', fontSize: '0.8rem', marginTop: '1rem' }} onClick={() => onNavigate('campaigns')}>
              Draft Recommendation
            </button>
          </div>
          
        </div>
      </div>
    </>
  );
}
