import React, { useState } from 'react';
import { Sparkles, HelpCircle, Cpu, BrainCircuit } from 'lucide-react';
import UploadZone from './components/UploadZone';
import ChatWindow from './components/ChatWindow';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function App() {
  const [activeDoc, setActiveDoc] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleUploadSuccess = (docData) => {
    setActiveDoc(docData);
    setChatHistory([]); // Clear chat when a new document is loaded
  };

  const handleReset = () => {
    setActiveDoc(null);
    setChatHistory([]);
  };

  const handleSendMessage = async (question) => {
    // 1. Append user message to history immediately
    const userMessage = { sender: 'user', text: question };
    setChatHistory((prev) => [...prev, userMessage]);
    setLoading(true);

    // 2. Build history payload from all previous turns (excluding the one we just added)
    //    Each turn: { role: "user"|"assistant", content: string }
    //    We cap at 10 prior turns inside the backend too, but trim here to keep payloads light.
    const priorTurns = chatHistory.slice(-10).map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text,
    }));

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: activeDoc.document_id,
          question: question,
          history: priorTurns,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to query the document');
      }

      const botMessage = {
        sender: 'bot',
        text: data.answer,
        citations: data.citations,
        isError: false,
      };
      setChatHistory((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error(err);
      setChatHistory((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: err.message || 'Could not reach the server. Make sure the backend is running and the Gemini API key is configured.',
          citations: [],
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header glass-panel">
        <div className="logo-container">
          <div className="logo-icon">
            <Sparkles size={20} />
          </div>
          <span className="logo-text">ResearchLens</span>
          <span className="badge-demo">RAG + Memory</span>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <Cpu size={16} style={{ color: 'var(--accent-primary)' }} />
          <span>gemini-3.6-flash</span>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <main className="main-content">
        {/* Sidebar Panel */}
        <section className="sidebar">
          <UploadZone
            activeDoc={activeDoc}
            onUploadSuccess={handleUploadSuccess}
            onReset={handleReset}
          />

          {/* How it works card */}
          <div className="glass-panel" style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4 style={{ fontFamily: 'var(--font-title)', fontWeight: 600, fontSize: '15px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HelpCircle size={16} style={{ color: 'var(--accent-secondary)' }} />
              How it works
            </h4>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p>
                <strong>1. Ingestion:</strong> PDF text is extracted and split into overlapping semantic chunks to preserve local context.
              </p>
              <p>
                <strong>2. Vector Index:</strong> Chunks are embedded with Google's <code>gemini-embedding-001</code> and indexed locally in a <strong>FAISS</strong> store.
              </p>
              <p>
                <strong>3. Retrieve &amp; Synthesize:</strong> Your question is embedded, top matching passages are retrieved, and the last <strong>10 conversation turns</strong> are injected into the prompt for multi-turn memory.
              </p>
            </div>
            <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: 'var(--text-muted)' }}>
              <span>FastAPI + FAISS</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <BrainCircuit size={11} style={{ color: 'var(--accent-primary)' }} />
                <span>Memory-enabled</span>
              </div>
            </div>
          </div>
        </section>

        {/* Chat Panel */}
        <section style={{ height: '100%', minHeight: 0 }}>
          <ChatWindow
            activeDoc={activeDoc}
            chatHistory={chatHistory}
            onSendMessage={handleSendMessage}
            loading={loading}
          />
        </section>
      </main>
    </div>
  );
}
