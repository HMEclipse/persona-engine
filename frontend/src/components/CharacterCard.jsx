import { Link } from 'react-router-dom';
import { MessageSquare, Edit, Trash2 } from 'lucide-react';

export default function CharacterCard({ character, onDelete }) {
  const initials = character.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <article className="character-card">
      <Link to={`/character/${character.id}`} className="character-avatar" aria-label={`Chat with ${character.name}`}>
        {character.avatar_url ? (
          <img src={character.avatar_url} alt={character.name} />
        ) : (
          <span className="avatar-initials">{initials}</span>
        )}
      </Link>
      <div className="character-info">
        <h3><Link to={`/character/${character.id}`}>{character.name}</Link></h3>
        {character.tagline && <p className="tagline">{character.tagline}</p>}
      </div>
      <div className="character-actions">
        <Link to={`/character/${character.id}`} className="btn character-chat" title={`Chat with ${character.name}`}>
          <MessageSquare size={16} />Start chat
        </Link>
        <Link to={`/character/${character.id}/edit`} className="btn btn-icon" title="Edit">
          <Edit size={18} />
        </Link>
        <button
          className="btn btn-icon btn-danger"
          title="Delete"
          onClick={() => onDelete(character.id)}
        >
          <Trash2 size={18} />
        </button>
      </div>
    </article>
  );
}
