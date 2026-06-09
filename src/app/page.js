"use client";

import { useState, useRef, useEffect } from "react";

// Simple markdown formatter helper to parse lists, headings, and bold text without third-party dependencies.
function formatMarkdown(text) {
  if (!text) return "";
  
  // Clean double brs
  let formatted = text;
  
  // Replace headers
  formatted = formatted.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  formatted = formatted.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  formatted = formatted.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  
  // Replace bold
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Line by line parsing for blockquotes and lists
  const lines = formatted.split('\n');
  let inList = false;
  let result = [];
  
  for (let line of lines) {
    const trimmed = line.trim();
    
    // Check blockquote
    if (trimmed.startsWith('> ')) {
      if (inList) {
        result.push('</ul>');
        inList = false;
      }
      const quoteContent = trimmed.replace(/^>\s*/, '');
      result.push(`<blockquote style="border-left: 3px solid var(--accent-gold); padding-left: 14px; margin: 12px 0; color: var(--text-secondary); font-style: italic;">${quoteContent}</blockquote>`);
      continue;
    }
    
    // Check list items
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('1. ') || trimmed.startsWith('2. ') || trimmed.startsWith('3. ') || trimmed.startsWith('4. ') || trimmed.startsWith('5. ')) {
      if (!inList) {
        result.push('<ul style="margin-left: 20px; margin-bottom: 12px; list-style-type: disc;">');
        inList = true;
      }
      // Remove list markers
      const itemContent = trimmed.replace(/^([\*\-]|([0-9]+\.))\s+/, '');
      result.push(`<li style="margin-bottom: 6px; line-height: 1.5;">${itemContent}</li>`);
    } else {
      if (inList) {
        result.push('</ul>');
        inList = false;
      }
      
      if (trimmed === '') {
        // Skip multiple empty lines or render simple break
        result.push('<div style="height: 8px;"></div>');
      } else if (!trimmed.startsWith('<h') && !trimmed.startsWith('<ul') && !trimmed.startsWith('<li') && !trimmed.startsWith('<block')) {
        result.push(`<p style="margin-bottom: 12px; line-height: 1.6;">${trimmed}</p>`);
      } else {
        result.push(trimmed);
      }
    }
  }
  
  if (inList) {
    result.push('</ul>');
  }
  
  return result.join('\n');
}

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [chatStarted, setChatStarted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [chatHistory, setChatHistory] = useState([
    "Diferenças Arábica e Robusta",
    "Moagem para Prensa Francesa",
    "Dicas de compra de grãos"
  ]);

  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of the chat list
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend) => {
    const messageContent = textToSend || input;
    if (!messageContent.trim()) return;

    if (!textToSend) setInput(""); // Clear input

    const newMessages = [...messages, { role: "user", content: messageContent }];
    setMessages(newMessages);
    setChatStarted(true);
    setIsLoading(true);

    // Add to simulated history if not already present
    if (!chatHistory.includes(messageContent) && messageContent.length < 35) {
      setChatHistory([messageContent, ...chatHistory.slice(0, 5)]);
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) {
        throw new Error("Erro na comunicação com a API");
      }

      const data = await response.json();
      setMessages([...newMessages, { role: "assistant", content: data.content }]);
      setIsDemoMode(data.isDemo ?? true);
    } catch (error) {
      console.error("Erro no chat:", error);
      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content: "Ops, ocorreu um erro ao processar sua pergunta. Por favor, tente novamente.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setChatStarted(false);
    setInput("");
    setSidebarOpen(false);
  };

  const loadHistoryItem = (topic) => {
    startNewChat();
    handleSendMessage(topic);
  };

  return (
    <div className="app-container">
      {/* Sidebar Backdrop for Mobile */}
      <div 
        className={`sidebar-backdrop ${sidebarOpen ? "open" : ""}`} 
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar Layout */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <svg className="brand-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
            <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
            <line x1="6" x2="6" y1="2" y2="4" />
            <line x1="10" x2="10" y1="2" y2="4" />
            <line x1="14" x2="14" y1="2" y2="4" />
          </svg>
          <span className="brand-title">Terca Café IA</span>
        </div>

        <button className="new-chat-btn" onClick={startNewChat}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Nova Conversa
        </button>

        <div className="sidebar-menu">
          <span className="menu-section-title">Histórico</span>
          {chatHistory.map((historyText, index) => (
            <button 
              key={index} 
              className="menu-item"
              onClick={() => loadHistoryItem(historyText)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
              {historyText}
            </button>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="api-status-badge">
            <div className={`api-status-dot ${!isDemoMode ? "active" : ""}`} />
            <span>{isDemoMode ? "Mecanismo: Mock IA" : "Mecanismo: Azure OpenAI"}</span>
          </div>
          <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)", textAlign: "center" }}>
            v1.0.0 · Pronto para Vercel
          </p>
        </div>
      </aside>

      {/* Main Area */}
      <main className="main-content">
        {/* Mobile Header bar */}
        <header className="mobile-header">
          <button className="menu-toggle-btn" onClick={() => setSidebarOpen(true)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <span className="brand-title" style={{ fontSize: "1rem" }}>Terca Café IA</span>
          <button className="menu-toggle-btn" onClick={startNewChat}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
            </svg>
          </button>
        </header>

        {!chatStarted ? (
          /* Welcome Dashboard (ChatGPT/Gemini home screen) */
          <div className="welcome-container">
            <div className="hero">
              <h1 className="hero-title" id="main-title">Especialista em Café</h1>
              <p className="hero-subtitle">
                Seu portal interativo sobre o universo dos cafés especiais. Escolha um tópico rápido ou pergunte diretamente ao assistente inteligente.
              </p>
            </div>

            {/* Coffee Info Cards */}
            <div className="info-grid">
              <div 
                className="info-card" 
                onClick={() => handleSendMessage("Me fale sobre grãos de café e suas espécies (Arábica e Robusta).")}
              >
                <div className="card-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <h3 className="card-title">Espécies de Grãos</h3>
                <p className="card-text">
                  Descubra as diferenças de altitude, cafeína e aroma entre o nobre Arábica e o encorpado Robusta.
                </p>
              </div>

              <div 
                className="info-card" 
                onClick={() => handleSendMessage("Quais os níveis de torra existentes e como influenciam no sabor?")}
              >
                <div className="card-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a10 10 0 0 0-10 10c0 5.523 4.477 10 10 10s10-4.477 10-10A10 10 0 0 0 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                </div>
                <h3 className="card-title">Níveis de Torra</h3>
                <p className="card-text">
                  Entenda como a torra clara, média e escura modificam a acidez, doçura e corpo do café na xícara.
                </p>
              </div>

              <div 
                className="info-card" 
                onClick={() => handleSendMessage("Quais as moagens corretas e métodos de preparo mais comuns?")}
              >
                <div className="card-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 2 7 12 12 22 7 12 2" />
                    <polyline points="2 17 12 22 22 17" />
                    <polyline points="2 12 12 17 22 12" />
                  </svg>
                </div>
                <h3 className="card-title">Métodos & Moagem</h3>
                <p className="card-text">
                  Da Prensa Francesa ao Espresso: conheça os graus de moagem exigidos para extrações perfeitas.
                </p>
              </div>
            </div>

            {/* Quick Suggestions */}
            <div className="suggestion-container">
              <span className="suggestion-title">Sugestões Rápidas</span>
              <div className="suggestion-chips">
                <button className="chip" onClick={() => handleSendMessage("Receita de café coado clássico de Hario V60")}>
                  ☕ Receita Hario V60
                </button>
                <button className="chip" onClick={() => handleSendMessage("Como escolher e comprar grãos de alta qualidade?")}>
                  🛒 Como escolher grãos
                </button>
                <button className="chip" onClick={() => handleSendMessage("Qual a diferença entre café tradicional de mercado e café especial?")}>
                  ✨ Tradicional vs Especial
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Active Chat Conversation view */
          <div className="chat-container">
            <div className="chat-scroll">
              {messages.map((msg, index) => (
                <div key={index} className={`chat-message ${msg.role === "user" ? "user" : "assistant"}`}>
                  {msg.role === "assistant" && (
                    <div className="avatar assistant">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                      </svg>
                    </div>
                  )}
                  
                  <div 
                    className="message-bubble"
                    dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.content) }}
                  />

                  {msg.role === "user" && (
                    <div className="avatar user">U</div>
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="chat-message assistant">
                  <div className="avatar assistant">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                    </svg>
                  </div>
                  <div className="message-bubble">
                    <div className="typing-indicator">
                      <div className="typing-dot" />
                      <div className="typing-dot" />
                      <div className="typing-dot" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
        )}

        {/* Input Bar (Fixed Bottom) */}
        <div className="input-area">
          <div className="input-wrapper">
            <div className="input-box">
              <textarea
                className="chat-input"
                placeholder="Pergunte ao Terca Café IA (ex: arábica, prensa francesa, torra)..."
                rows="1"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
              />
              <button 
                className="send-btn" 
                onClick={() => handleSendMessage()}
                disabled={isLoading || !input.trim()}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"></line>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                </svg>
              </button>
            </div>
            <p className="disclaimer">
              O Terca Café IA pode apresentar informações fictícias ou simulações. Use com sabedoria.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
