import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import SegmentBuilder from './components/SegmentBuilder';
import CampaignCreator from './components/CampaignCreator';
import CustomerManager from './components/CustomerManager';
import AICopilotPanel from './components/AICopilotPanel';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState('offline');
  const [refreshKey, setRefreshKey] = useState(0);

  // Poll server status to show in sidebar
  useEffect(() => {
    const checkServer = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/stats');
        if (res.ok) {
          setServerStatus('online');
        } else {
          setServerStatus('offline');
        }
      } catch (err) {
        setServerStatus('offline');
      }
    };

    checkServer();
    const interval = setInterval(checkServer, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleRefreshData = () => {
    // Increments a key to force reload children datasets if updated via AI Copilot
    setRefreshKey(prev => prev + 1);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard key={refreshKey} activeTab={activeTab} onNavigate={setActiveTab} />;
      case 'segments':
        return <SegmentBuilder key={refreshKey} />;
      case 'campaigns':
        return <CampaignCreator key={refreshKey} onNavigate={setActiveTab} />;
      case 'shoppers':
        return <CustomerManager key={refreshKey} />;
      default:
        return <Dashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <aside className="sidebar">
        <div>
          <div className="brand-section">
            <div className="brand-logo">X</div>
            <div className="brand-name">Xeno CRM</div>
          </div>
          
          <nav>
            <ul className="nav-links">
              <li>
                <div 
                  className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                >
                  📊 Dashboard
                </div>
              </li>
              <li>
                <div 
                  className={`nav-item ${activeTab === 'shoppers' ? 'active' : ''}`}
                  onClick={() => setActiveTab('shoppers')}
                >
                  👥 Shopper Registry
                </div>
              </li>
              <li>
                <div 
                  className={`nav-item ${activeTab === 'segments' ? 'active' : ''}`}
                  onClick={() => setActiveTab('segments')}
                >
                  🎯 Segments
                </div>
              </li>
              <li>
                <div 
                  className={`nav-item ${activeTab === 'campaigns' ? 'active' : ''}`}
                  onClick={() => setActiveTab('campaigns')}
                >
                  ✉️ Create Campaign
                </div>
              </li>
            </ul>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem' }}>CRM Server:</span>
            <span className={`status-badge ${serverStatus === 'offline' ? 'offline' : ''}`}>
              <span className="status-dot"></span>
              {serverStatus.toUpperCase()}
            </span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            Xeno Internship Drive 2026
          </div>
        </div>
      </aside>

      {/* Main dashboard content */}
      <main className="main-content">
        {renderContent()}
      </main>

      {/* Glowing Floating AI Copilot bubble button */}
      <button 
        className="copilot-toggle-btn animate-pulse-glow"
        onClick={() => setIsCopilotOpen(!isCopilotOpen)}
        title="Open Growth Copilot chat"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a10 10 0 0 1 10 10c0 5.523-4.477 10-10 10S2 17.523 2 12A10 10 0 0 1 12 2z"/>
          <path d="M12 8v4"/>
          <path d="M9 11h6"/>
          <path d="m10 15 2 2 2-2"/>
        </svg>
      </button>

      {/* AI Copilot Slide Drawer */}
      <AICopilotPanel 
        isOpen={isCopilotOpen} 
        onClose={() => setIsCopilotOpen(false)} 
        onRefreshData={handleRefreshData}
      />
    </div>
  );
}
