import React, { useState, useEffect } from 'react';

export default function CampaignCreator({ onNavigate }) {
  const [segments, setSegments] = useState([]);
  const [campaignName, setCampaignName] = useState('');
  const [selectedSegmentId, setSelectedSegmentId] = useState('');
  const [channel, setChannel] = useState('whatsapp');
  const [templateText, setTemplateText] = useState('');
  
  // AI copywriter states
  const [toneDescription, setToneDescription] = useState('');
  const [aiDrafts, setAiDrafts] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedDraftId, setSelectedDraftId] = useState(null);

  useEffect(() => {
    // Fetch segments to populate dropdown
    fetch('http://localhost:5000/api/segments')
      .then(res => res.json())
      .then(data => {
        setSegments(data);
        if (data.length > 0) {
          setSelectedSegmentId(data[0].id);
        }
      })
      .catch(err => console.error(err));
  }, []);

  const handleAiDraft = async () => {
    if (!toneDescription.trim()) {
      alert('Please specify a tone or campaign theme.');
      return;
    }

    const currentSegment = segments.find(s => s.id === selectedSegmentId);
    const segmentName = currentSegment ? currentSegment.name : 'Target Segment';

    setAiLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/campaigns/ai-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignName: campaignName || 'DTC Outreach',
          segmentName,
          channel,
          toneDescription
        })
      });

      if (res.ok) {
        const drafts = await res.json();
        setAiDrafts(drafts);
      } else {
        alert('AI service error. Triggering local mock compiler...');
      }
    } catch (err) {
      console.error('AI draft error:', err);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSelectDraft = (draft) => {
    setSelectedDraftId(draft.id);
    setTemplateText(draft.body);
  };

  const handleSaveCampaign = async (triggerSend = false) => {
    if (!campaignName.trim() || !selectedSegmentId || !templateText.trim()) {
      alert('Please fill out all fields before saving.');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: campaignName,
          segment_id: selectedSegmentId,
          channel,
          message_template: templateText
        })
      });

      if (res.ok) {
        const campaign = await res.json();
        if (triggerSend) {
          // Send immediately
          await fetch(`http://localhost:5000/api/campaigns/${campaign.id}/send`, { method: 'POST' });
        }
        // Redirect to dashboard
        onNavigate('dashboard');
      } else {
        const err = await res.json();
        alert('Save failed: ' + err.error);
      }
    } catch (err) {
      alert('Save failed: ' + err.message);
    }
  };

  return (
    <>
      <div>
        <h1 className="page-title">Create Campaign</h1>
        <p className="page-subtitle">Configure message dispatches and write custom marketing copies</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Main Campaign details */}
        <div className="card">
          <div className="card-title">Campaign Details</div>

          <div className="form-group">
            <label>Campaign Name</label>
            <input 
              type="text" 
              value={campaignName} 
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g. Father's Day Coffee discount" 
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Target Segment</label>
              {segments.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', padding: '0.75rem', background: 'rgba(0,0,0,0.15)', borderRadius: '8px' }}>
                  No segments found. Save a segment first!
                </div>
              ) : (
                <select value={selectedSegmentId} onChange={(e) => setSelectedSegmentId(e.target.value)}>
                  {segments.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.matched_count} shoppers)</option>
                  ))}
                </select>
              )}
            </div>

            <div className="form-group">
              <label>Delivery Channel</label>
              <select value={channel} onChange={(e) => setChannel(e.target.value)}>
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS (Text)</option>
                <option value="email">Email</option>
                <option value="rcs">RCS Rich SMS</option>
              </select>
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Message Template</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--text-muted)' }}>
                Placeholders: <code>{`{{name}}`}</code>, <code>{`{{first_name}}`}</code>, <code>{`{{last_category}}`}</code>
              </span>
            </label>
            <textarea 
              rows="6" 
              value={templateText} 
              onChange={(e) => setTemplateText(e.target.value)}
              placeholder="Type your campaign message here, or use the AI Assistant on the right to draft highly engaging copy options..."
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', borderTop: '1px solid var(--border-glass)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
            <button className="btn btn-secondary" onClick={() => onNavigate('dashboard')}>
              Cancel
            </button>
            <button className="btn btn-secondary" onClick={() => handleSaveCampaign(false)}>
              Save as Draft
            </button>
            <button className="btn btn-primary" onClick={() => handleSaveCampaign(true)}>
              🚀 Launch Campaign
            </button>
          </div>
        </div>

        {/* AI Copywriter Card */}
        <div className="card" style={{ background: 'linear-gradient(to bottom right, rgba(99, 102, 241, 0.08), rgba(14, 165, 233, 0.04))', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
          <h3 className="card-title" style={{ fontSize: '1rem', color: '#fff' }}>
            ⚡ AI Copywriter Assistant
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: '1.4' }}>
            Enter a prompt describing the theme or tone of your campaign (e.g. a humorous clearance announcement or a warm birthday coupon).
          </p>

          <div className="form-group">
            <textarea 
              rows="3" 
              value={toneDescription}
              onChange={(e) => setToneDescription(e.target.value)}
              placeholder="e.g. Write a cheeky message offering a 15% discount for returning users. Focus on high energy."
              style={{ width: '100%', resize: 'none' }}
            />
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', marginBottom: '1.5rem' }}
            onClick={handleAiDraft}
            disabled={aiLoading}
          >
            {aiLoading ? 'AI Drafting Options...' : 'Draft Templates'}
          </button>

          {aiDrafts.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <label>AI Options (Click to select)</label>
              {aiDrafts.map((draft) => (
                <div 
                  key={draft.id} 
                  className={`draft-card ${selectedDraftId === draft.id ? 'selected' : ''}`}
                  onClick={() => handleSelectDraft(draft)}
                >
                  <div>
                    {draft.subject && (
                      <div style={{ fontWeight: 700, fontSize: '0.8rem', color: '#fff', marginBottom: '0.35rem' }}>
                        Subject: {draft.subject}
                      </div>
                    )}
                    <div className="draft-body">{draft.body}</div>
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'right', marginTop: '0.5rem' }}>
                    Option #{draft.id}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </>
  );
}
