import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Send, Plus, ArrowLeft, Trash2, RotateCcw, PanelLeft, X } from 'lucide-react';
import {
  getCharacter,
  getConversations,
  createConversation,
  getConversation,
  deleteConversation,
  streamMessage,
  sendMessage,
} from '../api/client';
import ChatMessage from '../components/ChatMessage';

export default function Chat() {
  const { id: characterId, conversationId: urlConversationId } = useParams();
  const navigate = useNavigate();

  const [character, setCharacter] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Resolve character ID from URL
  const effectiveCharacterId = characterId || null;

  useEffect(() => {
    if (effectiveCharacterId) {
      loadCharacter(effectiveCharacterId);
      loadConversations(effectiveCharacterId);
    }
  }, [effectiveCharacterId]);

  useEffect(() => {
    if (urlConversationId) {
      loadConversation(urlConversationId);
    }
  }, [urlConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  async function loadCharacter(cid) {
    try {
      const data = await getCharacter(cid);
      setCharacter(data);
    } catch {
      setError('Character not found');
    }
  }

  async function loadConversations(cid) {
    try {
      const data = await getConversations(cid);
      setConversations(data);
      // Auto-select the first conversation or create one
      if (data.length > 0 && !urlConversationId) {
        loadConversation(data[0].id);
      } else if (data.length === 0 && !urlConversationId) {
        handleNewConversation();
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadConversation(convId) {
    try {
      const data = await getConversation(convId);
      setActiveConversation(data);
      setMessages(data.messages || []);
      setSidebarOpen(false);
      if (!character && data.character_id) {
        loadCharacter(data.character_id);
      }
    } catch {
      setError('Conversation not found');
    }
  }

  async function handleNewConversation() {
    if (!effectiveCharacterId) return;
    try {
      const conv = await createConversation(effectiveCharacterId);
      setConversations((prev) => [conv, ...prev]);
      setActiveConversation(conv);
      setMessages(conv.messages || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteConversation(convId) {
    try {
      await deleteConversation(convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConversation?.id === convId) {
        setActiveConversation(null);
        setMessages([]);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReset() {
    try {
      if (activeConversation) {
        await deleteConversation(activeConversation.id);
        setConversations((prev) => prev.filter((c) => c.id !== activeConversation.id));
      }
      await handleNewConversation();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!input.trim() || sending || !activeConversation) return;

    const userMessage = input.trim();
    setInput('');
    setSending(true);
    setError('');

    // Optimistically add user message
    const tempUserMsg = { id: 'temp-user', role: 'user', content: userMessage, order: messages.length };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      // Try streaming first
      let fullResponse = '';
      setStreamingText('');

      try {
        for await (const token of streamMessage(activeConversation.id, userMessage)) {
          fullResponse += token;
          setStreamingText(fullResponse);
        }
      } catch {
        // Fall back to non-streaming
        const result = await sendMessage(activeConversation.id, userMessage);
        fullResponse = result.message.content;
      }

      setStreamingText('');
      // Remove temp user message before reloading
      setMessages((prev) => prev.filter((m) => m.id !== 'temp-user'));

      // Reload conversation to get proper message IDs
      await loadConversation(activeConversation.id);
    } catch (err) {
      setError(err.message);
      setMessages((prev) => prev.filter((m) => m.id !== 'temp-user'));
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  if (error && !character) return <div className="loading">{error}</div>;
  if (!character) return <div className="loading">Loading...</div>;

  return (
    <div className="chat-page">
      {/* Sidebar */}
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close conversation history" onClick={() => setSidebarOpen(false)} />}
      <div className={`chat-sidebar ${sidebarOpen ? 'is-open' : ''}`} id="conversation-history">
        <div className="sidebar-header">
          <button className="btn btn-icon" onClick={() => navigate('/')} title="Back to characters" aria-label="Back to characters">
            <ArrowLeft size={18} />
          </button>
          <h3>{character.name}</h3>
          <button className="btn btn-icon mobile-history-toggle" onClick={() => setSidebarOpen(false)} title="Close history" aria-label="Close history"><X size={18} /></button>
        </div>
        <button className="btn btn-primary sidebar-new-chat" onClick={handleNewConversation}>
          <Plus size={16} /> New Chat
        </button>
        <div className="conversation-list">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className={`conversation-item ${activeConversation?.id === conv.id ? 'active' : ''}`}
            >
              <button className="conv-title" onClick={() => loadConversation(conv.id)}>{conv.title || 'Untitled'}</button>
              <button
                className="btn btn-icon btn-sm"
                title="Delete conversation"
                aria-label={`Delete ${conv.title || 'conversation'}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteConversation(conv.id);
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="chat-main">
        <div className="chat-header">
          <div className="chat-identity">
            <button className="btn btn-icon mobile-history-toggle" onClick={() => setSidebarOpen(true)} title="Conversation history" aria-label="Conversation history" aria-expanded={sidebarOpen} aria-controls="conversation-history"><PanelLeft size={19} /></button>
            {character.avatar_url && <img className="chat-header-avatar" src={character.avatar_url} alt="" />}
            <div><h2>{character.name}</h2>{character.tagline && <p>{character.tagline}</p>}</div>
          </div>
          <button 
            className="btn btn-icon" 
            onClick={handleReset}
            title="Start a new conversation"
          >
            <RotateCcw size={18} />
          </button>
        </div>
        
        <div className="chat-messages">
          {messages.map((msg, i) => (
            <ChatMessage key={msg.id || i} message={msg} characterName={character.name} />
          ))}
          {streamingText && (
            <ChatMessage
              message={{ role: 'assistant', content: streamingText }}
              characterName={character.name}
            />
          )}
          <div ref={messagesEndRef} />
        </div>

        {error && <div className="chat-error">{error}</div>}

        <form className="chat-input-form" onSubmit={handleSend}>
          <input
            ref={inputRef}
            type="text"
            aria-label={`Message ${character.name}`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${character.name}...`}
            disabled={sending || !activeConversation}
            autoFocus
          />
          <button type="submit" className="btn btn-primary" title="Send message" aria-label="Send message" disabled={sending || !input.trim() || !activeConversation}>
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
