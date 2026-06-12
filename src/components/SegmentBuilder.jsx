import React, { useState, useEffect } from 'react';

export default function SegmentBuilder() {
  const [segments, setSegments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  
  // Segment details
  const [segmentName, setSegmentName] = useState('');
  const [segmentDesc, setSegmentDesc] = useState('');
  const [rules, setRules] = useState([
    { field: 'total_spend', operator: '>=', value: '100' }
  ]);
  const [matchedCount, setMatchedCount] = useState(0);
  const [evalLoading, setEvalLoading] = useState(false);

  useEffect(() => {
    fetchSegments();
  }, []);

  useEffect(() => {
    // Evaluate match count whenever rules change
    if (rules.length > 0) {
      evaluateRules();
    } else {
      setMatchedCount(0);
    }
  }, [rules]);

  const fetchSegments = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/segments');
      if (res.ok) {
        const data = await res.json();
        setSegments(data);
      }
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch segments:', err);
      setLoading(false);
    }
  };

  const evaluateRules = async () => {
    setEvalLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Temp Evaluation', rules })
      });
      if (res.ok) {
        const data = await res.json();
        setMatchedCount(data.matched_count);
      }
    } catch (err) {
      console.error('Failed to evaluate rules:', err);
    } finally {
      setEvalLoading(false);
    }
  };

  const addRule = () => {
    setRules([...rules, { field: 'total_spend', operator: '>=', value: '100' }]);
  };

  const removeRule = (index) => {
    setRules(rules.filter((_, i) => i !== index));
  };

  const updateRule = (index, key, val) => {
    const updated = rules.map((r, i) => {
      if (i === index) {
        const nr = { ...r, [key]: val };
        // Clean default values on field change to avoid typing mismatch in SQL
        if (key === 'field') {
          if (val === 'purchased_category') nr.value = 'Clothing';
          else if (val === 'loyalty') nr.value = 'VIP';
          else if (val === 'gender') nr.value = 'Female';
          else nr.value = '100';
        }
        return nr;
      }
      return r;
    });
    setRules(updated);
  };

  const handleAiTranslate = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/segments/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt })
      });
      if (res.ok) {
        const data = await res.json();
        setSegmentName(data.name);
        setSegmentDesc(data.description);
        setRules(data.rules);
        setMatchedCount(data.matched_count);
      } else {
        alert('AI model error. Using mock response engine...');
      }
    } catch (err) {
      console.error('AI error:', err);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveSegment = async () => {
    if (!segmentName.trim()) {
      alert('Please provide a name for this segment.');
      return;
    }
    try {
      const res = await fetch('http://localhost:5000/api/segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: segmentName,
          description: segmentDesc,
          rules
        })
      });
      if (res.ok) {
        // Reset
        setSegmentName('');
        setSegmentDesc('');
        setRules([{ field: 'total_spend', operator: '>=', value: '100' }]);
        setAiPrompt('');
        fetchSegments();
      } else {
        const err = await res.json();
        alert('Save failed: ' + err.error);
      }
    } catch (err) {
      alert('Save failed: ' + err.message);
    }
  };

  const handleDeleteSegment = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this segment?')) return;
    try {
      const res = await fetch(`http://localhost:5000/api/segments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchSegments();
      }
    } catch (err) {
      console.error('Failed to delete segment:', err);
    }
  };

  const renderValueInput = (rule, index) => {
    if (rule.field === 'purchased_category') {
      return (
        <select value={rule.value} onChange={(e) => updateRule(index, 'value', e.target.value)}>
          <option value="Clothing">Clothing</option>
          <option value="Coffee">Coffee</option>
          <option value="Beauty">Beauty</option>
        </select>
      );
    }
    if (rule.field === 'loyalty') {
      return (
        <select value={rule.value} onChange={(e) => updateRule(index, 'value', e.target.value)}>
          <option value="Bronze">Bronze</option>
          <option value="Silver">Silver</option>
          <option value="Gold">Gold</option>
          <option value="VIP">VIP</option>
        </select>
      );
    }
    if (rule.field === 'gender') {
      return (
        <select value={rule.value} onChange={(e) => updateRule(index, 'value', e.target.value)}>
          <option value="Female">Female</option>
          <option value="Male">Male</option>
        </select>
      );
    }
    return (
      <input
        type="number"
        value={rule.value}
        onChange={(e) => updateRule(index, 'value', e.target.value)}
        placeholder="Value"
      />
    );
  };

  return (
    <>
      <div>
        <h1 className="page-title">Shopper Segments</h1>
        <p className="page-subtitle">Group shoppers into target lists based on behavioral data</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Rules Builder Card */}
        <div className="card">
          <div className="card-title">Define Segment Rules</div>
          
          <div className="form-group">
            <label>Segment Name</label>
            <input 
              type="text" 
              value={segmentName} 
              onChange={(e) => setSegmentName(e.target.value)}
              placeholder="e.g. VIP Coffee Lovers" 
            />
          </div>

          <div className="form-group">
            <label>Description (Optional)</label>
            <input 
              type="text" 
              value={segmentDesc} 
              onChange={(e) => setSegmentDesc(e.target.value)}
              placeholder="e.g. Shoppers with >$200 spend who purchase coffee" 
            />
          </div>

          <div style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <label>Matching Rules (AND)</label>
              <button className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={addRule}>
                + Add Condition
              </button>
            </div>

            {rules.length === 0 ? (
              <div style={{ padding: '1rem', border: '1px dashed var(--border-glass)', borderRadius: '8px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No rules added. Matches entire database.
              </div>
            ) : (
              rules.map((rule, idx) => (
                <div key={idx} className="rule-row">
                  <select value={rule.field} onChange={(e) => updateRule(idx, 'field', e.target.value)}>
                    <option value="total_spend">Total Spend ($)</option>
                    <option value="order_count">Order Count</option>
                    <option value="last_order_days">Inactivity Days</option>
                    <option value="purchased_category">Purchased Category</option>
                    <option value="loyalty">Loyalty Tier</option>
                    <option value="gender">Gender</option>
                  </select>

                  <select value={rule.operator} onChange={(e) => updateRule(idx, 'operator', e.target.value)}>
                    <option value="=">=</option>
                    <option value=">">&gt;</option>
                    <option value="<">&lt;</option>
                    <option value=">=">&gt;=</option>
                    <option value="<=">&lt;=</option>
                  </select>

                  {renderValueInput(rule, idx)}

                  <button className="btn btn-danger" style={{ padding: '0.55rem', borderRadius: '8px' }} onClick={() => removeRule(idx)}>
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-glass)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Matching Size: </span>
              <strong style={{ fontSize: '1.1rem', color: evalLoading ? 'var(--text-muted)' : 'var(--accent-success)' }}>
                {evalLoading ? 'Calculating...' : `${matchedCount} shoppers`}
              </strong>
            </div>
            
            <button className="btn btn-primary" onClick={handleSaveSegment} disabled={evalLoading}>
              Save Segment
            </button>
          </div>
        </div>

        {/* AI Copilot Segment Assist */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card" style={{ background: 'linear-gradient(to bottom right, rgba(99, 102, 241, 0.1), rgba(14, 165, 233, 0.05))', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
            <h3 className="card-title" style={{ fontSize: '1rem', color: '#fff' }}>
              ⚡ AI Natural Language Segmenter
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: '1.4' }}>
              Describe who you want to reach, and let the Copilot generate the segment query rules for you.
            </p>

            <textarea 
              rows="3" 
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g. Find fashion buyers who spent more than $150 and ordered in the last 30 days"
              style={{ width: '100%', resize: 'none', marginBottom: '1rem' }}
            />

            <button 
              className="btn btn-primary" 
              style={{ width: '100%' }}
              onClick={handleAiTranslate}
              disabled={aiLoading || !aiPrompt.trim()}
            >
              {aiLoading ? 'AI Thinking...' : 'Translate to Rules'}
            </button>
          </div>

          {/* List of Saved Segments */}
          <div className="card">
            <div className="card-title" style={{ fontSize: '1rem' }}>Active Segments</div>
            {loading ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Loading segments...</div>
            ) : segments.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '1rem 0' }}>No segments saved yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '280px', overflowY: 'auto' }}>
                {segments.map((seg) => (
                  <div 
                    key={seg.id} 
                    style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      padding: '0.75rem', 
                      background: 'rgba(255,255,255,0.02)', 
                      borderRadius: '8px',
                      border: '1px solid var(--border-glass)' 
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{seg.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                        {seg.matched_count} Shoppers · {seg.description || 'No description'}
                      </div>
                    </div>
                    
                    <button className="btn btn-danger" style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem', borderRadius: '4px' }} onClick={(e) => handleDeleteSegment(seg.id, e)}>
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
        </div>

      </div>
    </>
  );
}
