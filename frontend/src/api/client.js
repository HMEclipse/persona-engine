const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || 'Request failed');
  }
  if (res.status === 204) return null;
  return res.json();
}

// Characters
export const getCharacters = () => request('/characters/');
export const getCharacter = (id) => request(`/characters/${id}`);
export const createCharacter = (data) => request('/characters/', { method: 'POST', body: JSON.stringify(data) });
export const updateCharacter = (id, data) => request(`/characters/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const deleteCharacter = (id) => request(`/characters/${id}`, { method: 'DELETE' });
export const generateCharacter = (idea) => request('/characters/generate', { method: 'POST', body: JSON.stringify({ idea }) });

// Conversations
export const getConversations = (characterId) => request(`/characters/${characterId}/conversations`);
export const createConversation = (characterId) => request(`/characters/${characterId}/conversations`, { method: 'POST' });
export const getConversation = (conversationId) => request(`/conversations/${conversationId}`);
export const deleteConversation = (conversationId) => request(`/conversations/${conversationId}`, { method: 'DELETE' });

// Chat
export const sendMessage = (conversationId, message) =>
  request(`/conversations/${conversationId}/chat`, { method: 'POST', body: JSON.stringify({ message }) });

export async function* streamMessage(conversationId, message) {
  const res = await fetch(`${API_BASE}/conversations/${conversationId}/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || 'Stream request failed');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const payload = JSON.parse(line.slice(6));
        if (payload.error) throw new Error(payload.error);
        if (payload.done) return;
        if (payload.token) yield payload.token;
      }
    }
  }
}

// Settings
export const getSettings = () => request('/settings/');
export const updateSettings = (data) => request('/settings/', { method: 'PUT', body: JSON.stringify(data) });
export const clearDatabase = () => request('/settings/database', { method: 'DELETE' });

// User
export const getUser = () => request('/user/');
export const updateUser = (data) => request('/user/', { method: 'PUT', body: JSON.stringify(data) });
