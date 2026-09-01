export default function ChatMessage({ message, characterName }) {
  const isUser = message.role === 'user';

  return (
    <div className={`chat-message ${isUser ? 'user' : 'assistant'}`}>
      <div className="message-avatar">
        {isUser ? '🧑' : '🤖'}
      </div>
      <div className="message-content">
        <div className="message-sender">{isUser ? 'You' : characterName}</div>
        <div className="message-text">{message.content}</div>
      </div>
    </div>
  );
}
