import React, { useState, useEffect, useRef } from 'react';

export default function AICopilotPanel({ isOpen, onClose, onRefreshData }) {
  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: "👋 Hi there! I'm your Xeno Growth Copilot. I can help you build segments, draft copy, analyze campaign insights, or create campaigns in seconds. What would you like to build today?"
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const quickPrompts = [
    { label: "🏆 List VIP Customers", text: "Who are our top VIP shoppers?" },
    { label: "☕ Draft Coffee Lovers Campaign", text: "Draft a WhatsApp campaign for Coffee lovers" },
    { label: "📈 Summarize CRM Sales Stats", text: "Show me a quick summary of our sales stats" }
  ];

  useEffect(() => {
    // Scroll to bottom
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    // Add user message
    setMessages(prev => [...prev, { sender: 'user', text }]);
    if (!textToSend) setInputText('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:5000/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });

      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [...prev, { 
          sender: 'assistant', 
          text: data.reply,
          actions: data.actions || null 
        }]);
      } else {
        setMessages(prev => [...prev, { 
          sender: 'assistant', 
          text: "I encountered an error processing that request. Make sure the backend server is running." 
        }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { 
        sender: 'assistant', 
        text: "Connection lost. Please check if your CRM backend is online." 
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteAction = async (action) => {
    setLoading(true);
    try {
      const res = await fetch(action.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action.payload)
      });
      
      if (res.ok) {
        setMessages(prev => [...prev, {
          sender: 'assistant',
          text: `✅ Action completed successfully: **${action.label}** has been created in your CRM! Go check your dashboard or segment lists.`
        }]);
        if (onRefreshData) onRefreshData();
      } else {
        const err = await res.json();
        setMessages(prev => [...prev, {
          sender: 'assistant',
          text: `❌ Action failed: ${err.error}`
        }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        sender: 'assistant',
        text: "Could not execute the action. Network error."
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`copilot-panel ${isOpen ? 'open' : ''}`}>
      <div className="copilot-header">
        <div className="copilot-title">
          <span className="copilot-icon">⚡</span>
          <span>Growth AI Copilot</span>
        </div>
        <button 
          className="btn btn-secondary" 
          style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem' }}
          onClick={onClose}
        >
          Hide ✕
        </button>
      </div>

      <div className="copilot-body">
        {messages.map((msg, idx) => (
          <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start' }}>
            <div className={`chat-bubble ${msg.sender}`}>
              <div dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
            </div>
            
            {/* Interactive button trigger in chat bubble */}
            {msg.actions && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', padding: '0.25rem 0.5rem', alignSelf: 'flex-start' }}>
                {msg.actions.map((act, aIdx) => (
                  <button 
                    key={aIdx} 
                    className="btn btn-primary" 
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px' }}
                    onClick={() => handleExecuteAction(act)}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        
        {loading && (
          <div className="chat-bubble assistant" style={{ alignSelf: 'flex-start', fontStyle: 'italic' }}>
            Copilot is thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div style={{ padding: '0 1rem' }}>
        <div className="quick-prompts">
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>SUGGESTED TASKS</span>
          {quickPrompts.map((qp, idx) => (
            <button key={idx} className="quick-prompt-btn" onClick={() => handleSendMessage(qp.text)}>
              {qp.label}
            </button>
          ))}
        </div>
      </div>

      <div className="copilot-footer">
        <input 
          type="text" 
          placeholder="Ask anything..." 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
          style={{ flex: 1, padding: '0.6rem 0.8rem', fontSize: '0.85rem' }}
          disabled={loading}
        />
        <button className="btn btn-primary" onClick={() => handleSendMessage()} disabled={loading}>
          Send
        </button>
      </div>
    </div>
  );
}
