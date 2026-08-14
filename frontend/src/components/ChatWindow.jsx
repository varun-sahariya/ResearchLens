import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare, BookOpen, X, ChevronRight, Sparkles, AlertTriangle } from 'lucide-react';

export default function ChatWindow({ activeDoc, chatHistory, onSendMessage, loading }) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || loading || !activeDoc) return;
    onSendMessage(input.trim());
    setInput('');
  };

  // Auto-scroll to the latest message whenever history or loading changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, loading]);

  return (
    <div className="glass-panel chat-section">
      {/* Chat Header */}
      <div className="chat-header">
        <div
          className="chat-header-dot"
          style={{ backgroundColor: activeDoc ? 'var(--success)' : 'var(--text-muted)' }}
        />
        <span className="chat-header-title">
          {activeDoc ? `Chatting: ${activeDoc.filename}` : 'Interactive Document Chat'}
        </span>
        {activeDoc && chatHistory.length > 0 && (
          <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Sparkles size={11} style={{ color: 'var(--accent-primary)' }} />
            {Math.floor(chatHistory.length / 2)} turn{Math.floor(chatHistory.length / 2) !== 1 ? 's' : ''} remembered
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="chat-history">
        {chatHistory.length === 0 ? (
          <div className="empty-chat">
            <MessageSquare className="empty-chat-icon" size={48} />
            <h3 className="empty-chat-title">Analyze Documents Instantly</h3>
            <p className="empty-chat-desc">
              Upload a research paper, report, or textbook on the left. Once parsed, ask any question and receive precise answers with page citations — and follow-up questions remember what was already discussed.
            </p>
          </div>
        ) : (
          chatHistory.map((msg, index) => (
            <MessageItem key={index} message={msg} />
          ))
        )}

        {/* Thinking / Loading indicator */}
        {loading && (
          <div className="message-row bot">
            <div className="message-bubble thinking-bubble">
              <div className="typing-indicator">
                <div className="typing-dot" />
                <div className="typing-dot" />
                <div className="typing-dot" />
              </div>
              <span className="thinking-label">
                <Sparkles size={12} style={{ color: 'var(--accent-primary)' }} />
                ResearchLens is thinking...
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div className="chat-input-container">
        <form onSubmit={handleSubmit} className="chat-form">
          <input
            type="text"
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              !activeDoc
                ? 'Upload a document to begin chatting...'
                : 'Ask something about the document...'
            }
            disabled={!activeDoc || loading}
          />
          <button
            type="submit"
            className="btn-send"
            disabled={!activeDoc || loading || !input.trim()}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── MessageItem ─────────────────────────────────────────────────────────────
// Renders a single chat bubble. Handles citation tag injection and
// source snippet popovers. Error messages get a distinct red styling.

function MessageItem({ message }) {
  const isUser = message.sender === 'user';
  const isError = !isUser && message.isError === true;
  const [selectedCitation, setSelectedCitation] = useState(null);

  // Parse text and replace [N] markers with interactive citation badge spans
  const renderMessageText = (text, citations) => {
    if (!text) return null;
    const parts = text.split(/(\[\d+\])/g);
    return parts.map((part, idx) => {
      const match = part.match(/^\[(\d+)\]$/);
      if (match) {
        const citationId = parseInt(match[1], 10);
        const citation = citations?.find((c) => c.id === citationId);
        if (citation) {
          return (
            <span
              key={idx}
              className="citation-tag"
              onClick={() =>
                setSelectedCitation(selectedCitation?.id === citation.id ? null : citation)
              }
              title={`Source — Page ${citation.page}`}
            >
              {citationId}
            </span>
          );
        }
      }
      return part;
    });
  };

  return (
    <div className={`message-row ${isUser ? 'user' : 'bot'}`}>
      <div className={`message-bubble${isError ? ' error-bubble' : ''}`}>
        {/* Error icon row */}
        {isError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: 'var(--error)', fontSize: '13px', fontWeight: 600 }}>
            <AlertTriangle size={15} />
            <span>Error</span>
          </div>
        )}

        {/* Message text with optional inline citations */}
        <div className="message-text">
          {isUser
            ? message.text
            : renderMessageText(message.text, message.citations)}
        </div>

        {/* Sources footer — only on non-error bot messages with citations */}
        {!isUser && !isError && message.citations && message.citations.length > 0 && (
          <div className="sources-section">
            <div className="sources-title">
              <BookOpen size={12} />
              Sources Used
            </div>
            <div className="sources-grid">
              {message.citations.map((cit) => (
                <button
                  key={cit.id}
                  className={`source-badge ${selectedCitation?.id === cit.id ? 'highlighted' : ''}`}
                  onClick={() =>
                    setSelectedCitation(selectedCitation?.id === cit.id ? null : cit)
                  }
                >
                  <ChevronRight size={10} />
                  <span>[{cit.id}] Page {cit.page}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Inline source snippet popover */}
        {!isUser && selectedCitation && (
          <div className="source-snippet-popover">
            <div className="source-snippet-header">
              <span>Source [{selectedCitation.id}] — Page {selectedCitation.page}</span>
              <button className="source-snippet-close" onClick={() => setSelectedCitation(null)}>
                <X size={14} />
              </button>
            </div>
            <div style={{ fontStyle: 'italic', wordBreak: 'break-word' }}>
              "{selectedCitation.text}"
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
